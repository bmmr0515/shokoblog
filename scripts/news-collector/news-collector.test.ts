import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import type { LinkItem } from "../../src/types/blog";
import { isEligibleForAutoPublish, runNewsCollector } from "./index";
import { buildPrBody, buildPrTitle } from "./prBody";
import {
  classifyRelevance,
  computeRelevanceScore,
  parseEqualLoveNewsDetailHtml,
  parseEqualLoveNewsListHtml,
  parseEqualLoveScheduleListHtml,
  parseGoogleNewsRssXml,
  parseYouTubeRssXml,
} from "./sources";
import type { NewsCollectorConfig, SourceFetchResult } from "./types";
import {
  extractSourceArticleId,
  formatJstDate,
  formatJstIso,
  isWithinLookbackWindow,
  normalizeUrl,
} from "./utils";
import { validateCollectorDataFiles } from "./validate";

function makeTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shokoblog-news-test-"));
  const configPath = path.join(dir, "newsCollectorConfig.json");
  const defaultCfg: NewsCollectorConfig = {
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
  fs.writeFileSync(configPath, JSON.stringify(defaultCfg, null, 2), "utf-8");

  return {
    dir,
    configPath,
    candidatesFilePath: path.join(dir, "newsCandidates.json"),
    publishedAutoNewsPath: path.join(dir, "publishedAutoNews.json"),
    reportOutputPath: path.join(dir, "report.json"),
    prBodyOutputPath: path.join(dir, "auto-publish-summary.md"),
    prTitleOutputPath: path.join(dir, "commit-title.txt"),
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
    description:
      "2026年12月12日放送のテレビ東京『出没！アド街ック天国』に瀧脇笙古が出演。",
    thumbnailURL: "/images/logo.png",
    contentType: "tv",
    verified: true,
    lastCheckedAt: "2026-12-09T08:15:00.000Z",
  },
];

// 1. 初回実行・自動公開テスト
test("1. 初回実行: 一次確認済み記事を自動公開データへ反映し12必須フィールドを生成する", async () => {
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
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12530"],
            relevanceScore: 100,
          },
        ],
      }),
    ],
  });

  assert.equal(report.autoPublishedCandidates.length, 1);
  assert.equal(report.shouldCommitChanges, true);
  assert.equal(report.hasCriticalFailure, false);
  assert.equal(report.autoPublishedCandidates[0].reviewStatus, "auto_published");

  const validation = validateCollectorDataFiles({
    configPath: tmp.configPath,
    publishedAutoNewsPath: tmp.publishedAutoNewsPath,
    candidatesFilePath: tmp.candidatesFilePath,
  });
  assert.equal(validation.valid, true, validation.errors.join("\n"));
  assert.equal(validation.publishedCount, 1);
});

// 2. 新着0件テスト
test("2. 新着0件: 候補0件時は shouldCommitChanges=false となりファイル変更しない", async () => {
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

  assert.equal(report.autoPublishedCandidates.length, 0);
  assert.equal(report.shouldCommitChanges, false);
  assert.equal(fs.existsSync(tmp.publishedAutoNewsPath), false);
});

// 3. 自動公開対象と公開保留（GoogleニュースRSS・出典未直接確認）の厳格分離
test("3. 公開ゲート分離: 公式一次確認済みのみ自動公開し、GoogleニュースRSS・未直接確認は保留台帳のみにする", async () => {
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
            title: "【出演情報】日本テレビ系「発表！今年イチバン聴いた歌〜年間ミュージックアワード2026〜」※＝LOVE",
            sourceUrl: "https://equal-love.jp/news/detail/12528",
            sourceName: "日本テレビ系 / ＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-11",
            eventDate: "2026-12-28",
            summary: "2026年12月28日放送。日本テレビ系年末特番に出演。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式詳細直接確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12528"],
            relevanceScore: 80,
          },
          {
            title: "詳細ページ取得できなかった公式ニュース",
            sourceUrl: "https://equal-love.jp/news/detail/12598",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-11",
            eventDate: null,
            summary: "詳細未確認のため保留対象",
            category: "公式情報",
            contentType: "official",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "needs_verification",
            directSourceVerified: false,
            verificationNotes: "詳細ページ未取得",
            evidenceUrls: ["https://equal-love.jp/news/detail/12598"],
            relevanceScore: 95,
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
            summary: "Googleニュース検出の二次報道（自動公開禁止）",
            category: "ニュース",
            contentType: "news",
            tags: ["瀧脇笙古", "Instagram"],
            verificationStatus: "needs_verification",
            verificationNotes: "SNS投稿未確認",
            evidenceUrls: ["https://news.livedoor.com/article/detail/33026636/"],
            relevanceScore: 90,
          },
        ],
      }),
    ],
  });

  assert.equal(report.autoPublishedCandidates.length, 1);
  assert.equal(report.needsVerificationCandidates.length, 2);

  const published = JSON.parse(
    fs.readFileSync(tmp.publishedAutoNewsPath, "utf-8")
  ) as LinkItem[];
  assert.equal(published.length, 1);
  assert.equal(published[0].sourceURL, "https://equal-love.jp/news/detail/12528");
});

// 4. 重複記事・過去記事除外テスト
test("4. 重複記事・過去記事: URL正規化差・出典ID一致・過去記事を除外する", async () => {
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
            directSourceVerified: true,
            verificationNotes: "公式",
            evidenceUrls: ["https://equal-love.jp/news/detail/12504"],
            relevanceScore: 100,
          },
          {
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
            directSourceVerified: true,
            verificationNotes: "公式",
            evidenceUrls: ["https://equal-love.jp/news/detail/11999"],
            relevanceScore: 95,
          },
        ],
      }),
    ],
  });

  assert.equal(report.autoPublishedCandidates.length, 0);
  assert.equal(report.skippedDuplicates.length, 1);
  assert.equal(report.skippedStaleCount, 1);
  assert.equal(report.shouldCommitChanges, false);
});

// 5. 既存記事の続報は自動上書きせず保留台帳へ
test("5. 既存記事の続報: 同一イベントの新規発表は自動上書きせず update_candidate として保留する", async () => {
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
            directSourceVerified: true,
            verificationNotes: "公式続報",
            evidenceUrls: ["https://equal-love.jp/news/detail/12599"],
            relevanceScore: 100,
          },
        ],
      }),
    ],
  });

  assert.equal(report.autoPublishedCandidates.length, 0);
  assert.equal(report.updateCandidates.length, 1);
  assert.equal(report.updateCandidates[0].duplicateOf, "link-adomachi-20261127");
  assert.equal(fs.existsSync(tmp.publishedAutoNewsPath), false);
});

// 6. 情報取得失敗・異常検知停止テスト
test("6. 情報取得失敗: 主要公式ソース障害時は自動公開を完全停止する", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  const criticalReport = await runNewsCollector({
    ...tmp,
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
  assert.ok(criticalReport.abortedReason?.includes("自動公開を停止"));
  assert.equal(criticalReport.shouldCommitChanges, false);
});

// 7. HTML構造変更・公式SCHEDULEパーサーテスト
test("7. HTML構造変更と公式SCHEDULE: 構造変更検知およびSCHEDULE抽出・定例枠除外を確認する", () => {
  const brokenHtml = `<html><body><div class="redesigned-app">No links</div></body></html>`;
  assert.ok(parseEqualLoveNewsListHtml(brokenHtml).structureWarning !== null);
  assert.ok(parseEqualLoveScheduleListHtml(brokenHtml).structureWarning !== null);

  const schedHtml = `
    <a href="/schedule/detail/12393">メディア 小学館「美的 2027年2月号」※＝LOVE</a>
    <a href="/schedule/detail/10456">メディア ニッポン放送「＝LOVEのイコラフ」</a>
    <a href="/schedule/detail/12521">メディア 日本テレビ系「笑ってコラえて！」※齋藤樹愛羅</a>
  `;
  const parsed = parseEqualLoveScheduleListHtml(schedHtml);
  assert.equal(parsed.structureWarning, null);
  assert.equal(parsed.entries.length, 3);
  assert.equal(computeRelevanceScore(parsed.entries[0].title), 80);
  assert.equal(computeRelevanceScore(parsed.entries[1].title), 0);
  assert.equal(computeRelevanceScore(parsed.entries[2].title), 0);

  const detailParsed = parseEqualLoveNewsDetailHtml(
    `<div>小学館「美的 2027年2月号」※＝LOVE ＝LOVEが表紙を務めさせていただきます！ 【発売日】2026年12月22日（火） 【出版社】小学館 【出 演】＝LOVE</div>`,
    "2026-12-11"
  );
  assert.equal(detailParsed.eventDate, "2026-12-22");
  assert.equal(detailParsed.station, "小学館");

  assert.ok(parseYouTubeRssXml("<feed></feed>").structureWarning !== null);
  assert.ok(parseGoogleNewsRssXml("<rss><channel></channel></rss>").structureWarning !== null);
});

// 8. 再実行の冪等性テスト
test("8. 再実行の冪等性: 2回連続実行しても同じ記事を重複公開しない", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");
  const fetcher = async (): Promise<SourceFetchResult> => ({
    sourceKind: "equal_love_schedule",
    sourceLabel: "＝LOVE公式SCHEDULE",
    status: "ok",
    fetchedCount: 1,
    filteredCount: 1,
    message: "ok",
    items: [
      {
        title: "小学館「美的 2027年2月号」※＝LOVE",
        sourceUrl: "https://equal-love.jp/schedule/detail/12393",
        sourceName: "小学館 / ＝LOVE Official",
        sourceKind: "equal_love_schedule",
        publishedAt: "2026-12-11",
        eventDate: "2026-12-22",
        summary: "＝LOVE公式スケジュール掲載。＝LOVEが表紙を担当。発売日: 2026-12-22。",
        category: "ニュース",
        contentType: "magazine",
        tags: ["＝LOVE", "瀧脇笙古", "美的"],
        verificationStatus: "verified",
        directSourceVerified: true,
        verificationNotes: "公式確認済み",
        evidenceUrls: ["https://equal-love.jp/schedule/detail/12393"],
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
  assert.equal(first.autoPublishedCandidates.length, 1);

  const second = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [fetcher],
  });
  assert.equal(second.autoPublishedCandidates.length, 0);
  assert.equal(second.shouldCommitChanges, false);
});

// 9. 1日あたり自動公開上限と次回繰り越しテスト
test("9. 1日公開上限: maxPublishPerRun=1 のとき1件のみ公開し残りは次回繰り越しにする", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  const report = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    maxPublishPerRun: 1,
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
            title: "【出演情報】番組A ※瀧脇笙古",
            sourceUrl: "https://equal-love.jp/news/detail/12601",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-11",
            eventDate: "2026-12-20",
            summary: "番組A出演の詳細情報です。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12601"],
            relevanceScore: 100,
          },
          {
            title: "【出演情報】番組B ※＝LOVE",
            sourceUrl: "https://equal-love.jp/news/detail/12602",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-11",
            eventDate: "2026-12-21",
            summary: "番組B出演の詳細情報です。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12602"],
            relevanceScore: 80,
          },
        ],
      }),
    ],
  });

  assert.equal(report.autoPublishedCandidates.length, 1);
  assert.equal(report.autoPublishedCandidates[0].articleId, "auto-equal-love-news-12601");
  assert.equal(report.deferredByLimitCandidates.length, 1);
  assert.equal(report.deferredByLimitCandidates[0].articleId, "auto-equal-love-news-12602");

  // 翌回実行で繰り越し分の12602が自動公開されること
  const nextRun = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    maxPublishPerRun: 1,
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
            title: "【出演情報】番組A ※瀧脇笙古",
            sourceUrl: "https://equal-love.jp/news/detail/12601",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-11",
            eventDate: "2026-12-20",
            summary: "番組A出演の詳細情報です。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12601"],
            relevanceScore: 100,
          },
          {
            title: "【出演情報】番組B ※＝LOVE",
            sourceUrl: "https://equal-love.jp/news/detail/12602",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-11",
            eventDate: "2026-12-21",
            summary: "番組B出演の詳細情報です。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12602"],
            relevanceScore: 80,
          },
        ],
      }),
    ],
  });
  assert.equal(nextRun.autoPublishedCandidates.length, 1);
  assert.equal(nextRun.autoPublishedCandidates[0].articleId, "auto-equal-love-news-12602");
});

// 10. 停止スイッチ（Kill Switch）テスト
test("10. 自動公開停止スイッチ: autoPublishEnabled=false のときは公開ファイルへ一切書き込まない", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  const report = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    autoPublishEnabledOverride: false,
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
            title: "【出演情報】停止スイッチ検証番組 ※瀧脇笙古",
            sourceUrl: "https://equal-love.jp/news/detail/12609",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-11",
            eventDate: "2026-12-20",
            summary: "停止スイッチ確認用の詳細情報です。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12609"],
            relevanceScore: 100,
          },
        ],
      }),
    ],
  });

  assert.equal(report.autoPublishEnabled, false);
  assert.equal(report.shouldCommitChanges, false);
  assert.equal(fs.existsSync(tmp.publishedAutoNewsPath), false);
});

// 11. スキーマ・無断画像禁止・許可外ドメイン阻止・既存記事非削除テスト
test("11. スキーマ＆安全ルール検証: 許可外ドメイン・無断画像URL・既存記事削除を確実に検知して阻止する", () => {
  const tmp = makeTempWorkspace();
  fs.writeFileSync(
    tmp.candidatesFilePath,
    JSON.stringify({ schemaVersion: 1, lastRunAtJst: null, candidates: [] }),
    "utf-8"
  );

  // 許可外ドメイン + 無断外部画像を混入させた異常データ
  fs.writeFileSync(
    tmp.publishedAutoNewsPath,
    JSON.stringify([
      {
        id: "bad-1",
        title: "不正な二次報道テスト",
        sourceName: "外部サイト",
        sourceURL: "https://example.com/unofficial/1",
        publishedDate: "2026-12-11",
        year: 2026,
        category: "ニュース",
        tags: ["瀧脇笙古"],
        description: "外部サイトからの未許可混入テスト記事です。",
        thumbnailURL: "https://example.com/stolen-photo.jpg",
        contentType: "news",
        verified: true,
        lastCheckedAt: "2026-12-11T08:00:00+09:00",
      },
    ]),
    "utf-8"
  );

  const res = validateCollectorDataFiles({
    configPath: tmp.configPath,
    publishedAutoNewsPath: tmp.publishedAutoNewsPath,
    candidatesFilePath: tmp.candidatesFilePath,
    previousPublishedIds: ["existing-must-not-delete"],
  });

  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes("許可外ドメイン")));
  assert.ok(res.errors.some((e) => e.includes("無断画像防止ルール違反")));
  assert.ok(res.errors.some((e) => e.includes("削除されています")));

  // 自動公開ゲート単体検証（Google News RSS は絶対 false）
  const cfg = JSON.parse(fs.readFileSync(tmp.configPath, "utf-8")) as NewsCollectorConfig;
  const gate = isEligibleForAutoPublish(
    {
      title: "Googleニュース経由記事",
      sourceUrl: "https://news.google.com/rss/articles/xyz",
      sourceName: "Google News",
      sourceKind: "google_news_rss",
      publishedAt: "2026-12-11",
      eventDate: null,
      summary: "テスト",
      category: "ニュース",
      contentType: "news",
      tags: ["瀧脇笙古"],
      verificationStatus: "verified",
      directSourceVerified: true,
      verificationNotes: "",
      evidenceUrls: [],
      relevanceScore: 100,
    },
    cfg
  );
  assert.equal(gate.eligible, false);
});

// 12. ワークフロー安全ゲート＆タイムゾーン検証テスト
test("12. ワークフロー安全設定とタイムゾーン: cron UTC23:00・変更ホワイトリスト・全テスト/ビルドゲートを検証する", () => {
  const workflowPath = path.resolve(
    process.cwd(),
    ".github/workflows/daily-news-collector.yml"
  );
  const yml = fs.readFileSync(workflowPath, "utf-8");

  assert.ok(yml.includes("cron: '0 23 * * *'"));
  assert.ok(yml.includes("workflow_dispatch:"));
  assert.ok(yml.includes("concurrency:"));
  assert.ok(yml.includes("AUTO_PUBLISH_ENABLED"));
  assert.ok(yml.includes("npm run news:validate -- --check-no-deletions-from-git"));
  assert.ok(yml.includes("npm run news:test"));
  assert.ok(yml.includes("npx tsc --noEmit"));
  assert.ok(yml.includes("npm run build"));
  assert.ok(yml.includes("actions/upload-artifact@v4"));

  const utcScheduled = new Date("2026-12-10T23:00:00.000Z");
  assert.equal(formatJstDate(utcScheduled), "2026-12-11");
  assert.equal(formatJstIso(utcScheduled), "2026-12-11T08:00:00+09:00");
  assert.equal(isWithinLookbackWindow("2026-12-09", utcScheduled, 14), true);

  const summary = buildPrBody({
    runAtJst: "2026-12-11T08:00:00+09:00",
    runDateJst: "2026-12-11",
    lookbackDays: 14,
    dryRun: true,
    autoPublishEnabled: true,
    maxPublishPerRun: 3,
    sourceResults: [],
    autoPublishedCandidates: [],
    deferredByLimitCandidates: [],
    newCandidates: [],
    updateCandidates: [],
    needsVerificationCandidates: [],
    skippedDuplicates: [],
    skippedStaleCount: 0,
    shouldCommitChanges: false,
    shouldCreateOrUpdatePr: false,
    hasCriticalFailure: false,
    abortedReason: null,
    warnings: [],
  });
  assert.ok(summary.includes("DRY RUN"));
  assert.ok(buildPrTitle({
    runAtJst: "2026-12-11T08:00:00+09:00",
    runDateJst: "2026-12-11",
    lookbackDays: 14,
    dryRun: false,
    autoPublishEnabled: true,
    maxPublishPerRun: 3,
    sourceResults: [],
    autoPublishedCandidates: [],
    deferredByLimitCandidates: [],
    newCandidates: [],
    updateCandidates: [],
    needsVerificationCandidates: [],
    skippedDuplicates: [],
    skippedStaleCount: 0,
    shouldCommitChanges: false,
    shouldCreateOrUpdatePr: false,
    hasCriticalFailure: false,
    abortedReason: null,
    warnings: [],
  }).includes("2026-12-11"));
});

// 13. シリーズ番組の別放送回・別イベント誤保留防止テスト
test("13. 別放送回・別イベント識別: CDTVの12/14回が公開済みでも12/21回と2027/3/27横浜ライブは新規判定される", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-16T08:00:00+09:00");

  const existingWithCdtv: LinkItem[] = [
    ...SAMPLE_EXISTING_PUBLISHED,
    {
      id: "link-cdtv-christmas-20261130",
      title: "＝LOVE、CDTVクリスマス特番で『とくべチュ、して』『ラブソングに襲われる』を披露へ！",
      sourceName: "TBS系 / ＝LOVE Official",
      sourceURL: "https://equal-love.jp/news/detail/12506",
      publishedDate: "2026-11-30",
      year: 2026,
      category: "テレビ・ラジオ",
      tags: ["＝LOVE", "瀧脇笙古", "CDTVライブ！ライブ！"],
      description:
        "2026年12月14日（月）18:30〜21:30放送のTBS系『CDTVライブ！ライブ！クリスマス LOVE SONG Fes.』に＝LOVEの出演が決定。",
      thumbnailURL: "/images/logo.png",
      contentType: "tv",
      verified: true,
      lastCheckedAt: "2026-12-09T08:15:00.000Z",
    },
  ];

  const report = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    existingPublishedItems: existingWithCdtv,
    sourceFetchers: [
      async () => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "ok",
        fetchedCount: 3,
        filteredCount: 3,
        message: "ok",
        items: [
          {
            title: "【出演情報】TBS系「CDTVライブ！ライブ！クリスマス年間ランキングFes.」 ※＝LOVE",
            sourceUrl: "https://equal-love.jp/news/detail/12554",
            sourceName: "TBS系 / ＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-14",
            eventDate: "2026-12-21",
            summary: "＝LOVE公式サイト発表（2026-12-14）。放送・開催日: 2026-12-21（18:00～22:00）／放送局・媒体: TBS系／出演: ＝LOVE。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古", "CDTVライブ！ライブ！"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12554"],
            relevanceScore: 80,
            subjectScope: "group_all",
          },
          {
            title: "【出演情報】「CDTVライブ！ライブ！春の大感謝祭2027」に＝LOVEの出演が決定！",
            sourceUrl: "https://equal-love.jp/news/detail/12552",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-14",
            eventDate: "2027-03-27",
            summary: "＝LOVE公式サイト発表（2026-12-14）。放送・開催日: 2027-03-27（開場16:30 開演18:00）／会場: Kアリーナ横浜／出演: ＝LOVE。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古", "CDTVライブ！ライブ！"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12552"],
            relevanceScore: 80,
            subjectScope: "group_all",
          },
          {
            title: "TBS系『CDTVライブ！ライブ！クリスマス LOVE SONG Fes.』タイムテーブル発表 ※＝LOVE",
            sourceUrl: "https://equal-love.jp/news/detail/12599",
            sourceName: "TBS系 / ＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-14",
            eventDate: "2026-12-14",
            summary: "12月14日放送回のタイムテーブル続報。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古", "CDTVライブ！ライブ！"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12599"],
            relevanceScore: 80,
            subjectScope: "group_all",
          },
        ],
      }),
    ],
  });

  // 12/21回と2027/3/27回は別イベントのため自動公開、同日12/14回のタイムテーブルは続報保留
  assert.equal(report.autoPublishedCandidates.length, 2);
  assert.equal(report.updateCandidates.length, 1);
  assert.equal(report.updateCandidates[0].articleId, "auto-equal-love-news-12599");
  assert.equal(report.updateCandidates[0].duplicateOf, "link-cdtv-christmas-20261130");
});

// 14. 関連度分類・定例枠除外・店舗特典保留・詳細日付パーサー・記事単位追跡テスト
test("14. 精度強化＆追跡監査: 定例枠除外・店舗特典保留・出演日抽出・記事単位レポートを検証する", async () => {
  // 定例枠に ※＝LOVE が付いていても確実に除外されること
  const regular = classifyRelevance("フジテレビ・FODプレミアム「キミはもっと＝LOVEを愛せるか!!!」※＝LOVE");
  assert.equal(regular.score, 0);

  // 本人・全体・他メンバー・店舗特典の明確区分
  const solo = classifyRelevance("【出演情報】テレビ朝日系「くりぃむクイズ ミラクル9」※音嶋莉沙、瀧脇笙古");
  assert.equal(solo.subjectScope, "shoko_personal");
  assert.equal(solo.score, 100);

  const other = classifyRelevance("【出演情報】Netflixシリーズ「フジヤマBOY」大谷映美里の出演が決定！");
  assert.equal(other.subjectScope, "other_member");
  assert.equal(other.score, 0);

  const promo = classifyRelevance("12月23日(水)発売 『＝LOVE STADIUM LIVE「Beyond \"KYUN\"♡」』 店舗購入者特典決定！");
  assert.equal(promo.subjectScope, "group_all");
  assert.equal(promo.score, 65);

  // 【出演日】と【会 場】と SCHEDULE ヘッダー日付の抽出
  const liveDetail = parseEqualLoveNewsDetailHtml(
    "【公演名】CDTVライブ！ライブ！春の大感謝祭2027【会 場】Kアリーナ横浜【出演日】2027年3月27日（土）【時 間】開場16:30 開演18:00【出 演】＝LOVE",
    "2026-12-14"
  );
  assert.equal(liveDetail.eventDate, "2027-03-27");
  assert.ok(liveDetail.bodySummary.includes("Kアリーナ横浜"));

  const schedDetail = parseEqualLoveNewsDetailHtml(
    "SCHEDULE 12.23 WED.2026 リリース 【発売日】＝LOVE STADIUM LIVE「Beyond \"KYUN\"♡」 映像商品",
    "2026-12-16"
  );
  assert.equal(schedDetail.eventDate, "2026-12-23");

  // 店舗特典（score=65 < 75）は無条件自動公開されず、関連性不足として保留＆追跡記録されること
  const tmp = makeTempWorkspace();
  const report = await runNewsCollector({
    ...tmp,
    referenceDate: new Date("2026-12-16T18:00:00+09:00"),
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [
      async () => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "ok",
        fetchedCount: 2,
        filteredCount: 1,
        message: "ok",
        items: [
          {
            title: "12月23日(水)発売 『＝LOVE STADIUM LIVE「Beyond \"KYUN\"♡」』 店舗購入者特典決定！",
            sourceUrl: "https://equal-love.jp/news/detail/12551",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-16",
            eventDate: null,
            summary: "＝LOVE公式サイト発表（2026-12-16）。詳細は公式出典ページをご確認ください。",
            category: "公式情報",
            contentType: "official",
            tags: ["＝LOVE", "瀧脇笙古", "公式情報"],
            verificationStatus: "verified",
            directSourceVerified: true,
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12551"],
            relevanceScore: 65,
            subjectScope: "group_all",
          },
        ],
        excludedItems: [
          {
            title: "【お知らせ】メンバーへのファンレター・プレゼントについて",
            sourceUrl: "https://equal-love.jp/news/detail/12541",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-12",
            eventDate: null,
            subjectScope: "unclear",
            relevanceScore: 0,
            reasonCategory: "関連性不足",
            reasonDetail: "優先テーマ・出演情報に該当しない一般お知らせのため除外",
          },
        ],
      }),
    ],
  });

  assert.equal(report.autoPublishedCandidates.length, 0);
  assert.equal(report.needsVerificationCandidates.length, 1);
  assert.equal(report.auditSummary?.heldLowRelevance, 1);
  assert.equal(report.auditSummary?.excludedIrrelevant, 1);
  assert.ok(buildPrBody(report).includes("記事単位の判定・除外理由トラッキング"));
});
