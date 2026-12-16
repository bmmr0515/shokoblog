import axios from "axios";
import * as cheerio from "cheerio";
import type { Category, ContentType } from "../../src/types/blog";
import type {
  ExcludedSourceItem,
  RawFetchedItem,
  SourceFetchResult,
  SubjectScope,
} from "./types";
import {
  formatJstDate,
  isWithinLookbackWindow,
  normalizeUrl,
  parseJapaneseOrIsoDate,
  sanitizeExternalText,
} from "./utils";

const USER_AGENT =
  "ShokoblogNewsCollector/1.0 (+https://shokoblog.vercel.app/; polite-collector)";
const HTTP_TIMEOUT_MS = 12000;
const REQUEST_INTERVAL_MS = 350;

// 瀧脇笙古さん個人を最優先し、他メンバー単独記事を除外するための定義
const OTHER_MEMBERS = [
  "大谷映美里",
  "大場花菜",
  "音嶋莉沙",
  "齋藤樹愛羅",
  "佐々木舞香",
  "髙松瞳",
  "高松瞳",
  "野口衣織",
  "諸橋沙夏",
  "山本杏奈",
];

const SHOKO_KEYWORDS = [
  "瀧脇笙古",
  "瀧脇",
  "笙古",
  "しょこ",
  "BAY☆スタ",
  "ベイスターズ",
  "横浜DeNA",
  "ハマスタ",
  "プロ野球ニュース",
  "マラソン",
  "サブ4",
  "SASUKE",
  "クックアイドル",
];

const GROUP_IMPORTANT_KEYWORDS = [
  "※＝LOVE",
  "※=LOVE",
  "東京ドーム",
  "TOKYO DOME",
  "DOME LIVE",
  "STADIUM LIVE",
  "バンテリンドーム",
  "FC先行",
  "紅白",
  "レコード大賞",
  "FNS歌謡祭",
  "ベストアーティスト",
  "ミュージックステーション",
  "Mステ",
  "CDTV",
  "Venue101",
  "今年イチバン聴いた歌",
  "年間ミュージックアワード",
  "Music Video",
  "MV",
  "シングル",
  "アルバム",
  "ツアー",
  "ライブ",
  "コンサート",
  "グッズ",
  "生写真",
  "映像商品",
];

// 店舗特典・販促キャンペーン系（公式一次情報だが関連度基準75未満の手動確認保留に分類）
const GROUP_PROMO_KEYWORDS = [
  "店舗購入者特典",
  "購入者特典",
  "購入特典",
  "応援キャンペーン",
  "パネル展",
  "CDショップ",
  "ショップでの",
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface RelevanceAssessment {
  score: number;
  subjectScope: SubjectScope;
  reason: string;
}

/**
 * 瀧脇笙古さんへの関連度スコア (0〜100) と対象区分（本人 / ＝LOVE全体 / 他メンバー）を算出
 */
export function classifyRelevance(title: string, body = ""): RelevanceAssessment {
  const combined = `${title} ${body}`;

  // 1. バースデーメッセージ募集・定例レギュラー枠（出演メンバー未指定の繰り返し枠）を最優先で除外
  if (
    title.includes("バースデーメッセージ") ||
    title.includes("生誕祭") ||
    title.includes("＝LOVEのイコラフ") ||
    title.includes("キミはもっと＝LOVEを愛せるか") ||
    title.includes("アイ=ラブ！げーみんぐ")
  ) {
    return {
      score: 0,
      subjectScope: "group_all",
      reason: "定例レギュラー枠・バースデー募集のため自動収集対象外",
    };
  }

  // 2. 「※◯◯」の出演指定がある場合に本人／グループ全体／他メンバー単独を厳密判定
  const castMatch = title.match(/※([^\n]+)/);
  if (castMatch) {
    const castStr = castMatch[1].trim();
    if (castStr.includes("瀧脇") || castStr.includes("笙古")) {
      return {
        score: 100,
        subjectScope: "shoko_personal",
        reason: `公式出演指定に瀧脇笙古を明記 (※${castStr})`,
      };
    }
    if (castStr.includes("＝LOVE") || castStr.includes("=LOVE")) {
      return {
        score: 80,
        subjectScope: "group_all",
        reason: `＝LOVE全体出演情報 (※${castStr})`,
      };
    }
    return {
      score: 0,
      subjectScope: "other_member",
      reason: `他メンバー単独・出演指定に瀧脇笙古なし (※${castStr})`,
    };
  }

  // 3. タイトル・本文に瀧脇笙古本人または本人固有キーワードを含む場合
  const hasShoko = SHOKO_KEYWORDS.some((kw) => combined.includes(kw));
  if (hasShoko) {
    if (combined.includes("瀧脇笙古") || combined.includes("瀧脇")) {
      return {
        score: 95,
        subjectScope: "shoko_personal",
        reason: "瀧脇笙古さん本人名を明記",
      };
    }
    return {
      score: 88,
      subjectScope: "shoko_personal",
      reason: "瀧脇笙古さん固有活動キーワードに一致",
    };
  }

  // 4. 他メンバー名のみがタイトルに含まれ、瀧脇笙古が含まれない記事は除外
  const matchedOther = OTHER_MEMBERS.find((m) => title.includes(m));
  if (matchedOther) {
    return {
      score: 0,
      subjectScope: "other_member",
      reason: `他メンバー単独記事のため除外 (${matchedOther})`,
    };
  }

  // 5. ＝LOVE全体の店舗別購入特典・応援キャンペーン系（関連度65: 自動公開せず手動確認保留）
  const matchedPromo = GROUP_PROMO_KEYWORDS.find((kw) => title.includes(kw));
  if (matchedPromo) {
    return {
      score: 65,
      subjectScope: "group_all",
      reason: `＝LOVE全体リリース関連の店舗特典・キャンペーン情報 (${matchedPromo}) のため手動確認保留対象`,
    };
  }

  // 6. ＝LOVE全体の出演情報（タイトルに【出演情報】＋＝LOVE）
  if (
    title.includes("出演情報") &&
    (title.includes("＝LOVE") || title.includes("=LOVE"))
  ) {
    return {
      score: 80,
      subjectScope: "group_all",
      reason: "＝LOVE全体の公式出演情報",
    };
  }

  // 7. ＝LOVE 全体の重要ニュース（次点）
  const matchedGroup = GROUP_IMPORTANT_KEYWORDS.find((kw) =>
    combined.includes(kw)
  );
  if (matchedGroup) {
    return {
      score: 75,
      subjectScope: "group_all",
      reason: `＝LOVE全体の重要ニュース (${matchedGroup})`,
    };
  }

  return {
    score: 0,
    subjectScope:
      title.includes("＝LOVE") || title.includes("=LOVE") || title.includes("イコラブ")
        ? "group_all"
        : "unclear",
    reason: "優先テーマ・出演情報に該当しない一般お知らせのため除外",
  };
}

/**
 * 瀧脇笙古さんへの関連度スコア (0〜100) を算出（既存互換ラッパー）
 * 0 は対象外（他メンバー単独など）
 */
export function computeRelevanceScore(title: string, body = ""): number {
  return classifyRelevance(title, body).score;
}

export function inferCategory(title: string, body = "", sourceName = ""): Category {
  const combined = `${title} ${body}`.toLowerCase();
  if (
    combined.includes("ベイスターズ") ||
    combined.includes("bay☆スタ") ||
    combined.includes("ハマスタ") ||
    combined.includes("プロ野球ニュース")
  ) {
    return "ベイスターズ";
  }
  if (
    combined.includes("マラソン") ||
    combined.includes("ランニング") ||
    combined.includes("sasuke")
  ) {
    return "マラソン・スポーツ";
  }
  if (combined.includes("料理") || combined.includes("クック")) {
    return "料理";
  }
  if (combined.includes("インタビュー") || combined.includes("対談")) {
    return "インタビュー";
  }
  if (sourceName.toLowerCase().includes("youtube")) {
    return "YouTube";
  }
  if (
    combined.includes("テレビ") ||
    combined.includes("放送") ||
    combined.includes("ラジオ") ||
    combined.includes("nhk") ||
    combined.includes("tbs") ||
    combined.includes("フジテレビ") ||
    combined.includes("日本テレビ") ||
    combined.includes("テレビ朝日") ||
    combined.includes("テレビ東京") ||
    combined.includes("出演情報")
  ) {
    return "テレビ・ラジオ";
  }
  if (
    combined.includes("ドーム") ||
    combined.includes("ライブ") ||
    combined.includes("コンサート") ||
    combined.includes("グッズ") ||
    combined.includes("生写真") ||
    combined.includes("fc先行")
  ) {
    return "公式情報";
  }
  return "ニュース";
}

export function inferContentType(
  category: Category,
  url: string,
  title: string
): ContentType {
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return "youtube";
  }
  if (category === "テレビ・ラジオ") return "tv";
  if (category === "インタビュー") return "interview";
  if (title.includes("掲載情報") || title.includes("雑誌")) return "magazine";
  if (lower.includes("equal-love.jp/news/")) return "official";
  return "news";
}

function buildTags(title: string, body: string, category: Category): string[] {
  const tags = new Set<string>(["＝LOVE", "瀧脇笙古", category]);
  const combined = `${title} ${body}`;
  const tagMap: Array<[string, string]> = [
    ["ミラクル9", "くりぃむクイズ ミラクル9"],
    ["今年イチバン聴いた歌", "今年イチバン聴いた歌"],
    ["アド街", "出没！アド街ック天国"],
    ["Venue101", "Venue101"],
    ["CDTV", "CDTVライブ！ライブ！"],
    ["FNS歌謡祭", "FNS歌謡祭"],
    ["紅白", "NHK紅白歌合戦"],
    ["東京ドーム", "東京ドーム"],
    ["バンテリンドーム", "バンテリンドーム ナゴヤ"],
    ["ベイスターズ", "横浜DeNAベイスターズ"],
    ["FLASH", "FLASH"],
    ["美的", "美的"],
    ["バブーシュカ", "Instagram"],
  ];
  for (const [kw, tag] of tagMap) {
    if (combined.includes(kw)) tags.add(tag);
  }
  return Array.from(tags);
}

/**
 * ＝LOVE公式 NEWS 一覧HTMLの純粋パーサー（テスト可能）
 */
export function parseEqualLoveNewsListHtml(html: string): {
  entries: Array<{ title: string; url: string; publishedAt: string }>;
  structureWarning: string | null;
} {
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const entries: Array<{ title: string; url: string; publishedAt: string }> = [];

  $("a[href*='/news/detail/']").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    const url = href.startsWith("http")
      ? href
      : `https://equal-love.jp${href.startsWith("/") ? href : `/${href}`}`;
    const norm = normalizeUrl(url);
    if (seen.has(norm)) return;

    const rawText = sanitizeExternalText($(el).text(), 250);
    const parentText = sanitizeExternalText($(el).parent().text(), 300);
    const dateStr =
      parseJapaneseOrIsoDate(rawText) || parseJapaneseOrIsoDate(parentText);

    // リンク内テキストから日付・NEWラベル・カテゴリラベルを取り除く
    const cleanTitle = rawText
      .replace(/^(メディア|お知らせ|ライブ\/イベント|グッズ|リリース)\s*/i, "")
      .replace(/\d{4}[./-]\d{1,2}[./-]\d{1,2}\s*/g, "")
      .replace(/\bNEW\b\s*/gi, "")
      .trim();

    if (cleanTitle.length >= 4 && dateStr) {
      seen.add(norm);
      entries.push({ title: cleanTitle, url: norm, publishedAt: dateStr });
    }
  });

  if (entries.length === 0) {
    return {
      entries: [],
      structureWarning:
        "＝LOVE公式NEWS一覧から /news/detail/ リンクを1件も抽出できませんでした（HTML構造変更の可能性あり）",
    };
  }

  return { entries, structureWarning: null };
}

/**
 * ＝LOVE公式 NEWS 詳細ページHTMLの純粋パーサー（発表日・放送日/開催日・詳細抽出）
 */
export function parseEqualLoveNewsDetailHtml(
  html: string,
  fallbackPublishedAt: string
): {
  eventDate: string | null;
  broadcastTime: string | null;
  station: string | null;
  cast: string | null;
  bodySummary: string;
} {
  const $ = cheerio.load(html);
  $("script, style, header, footer, nav").remove();

  const text = sanitizeExternalText($.root().text(), 3000);
  const fallbackYear =
    parseInt(fallbackPublishedAt.slice(0, 4), 10) || new Date().getFullYear();

  const datePatterns = [
    /【(?:放送日|発売日|開催日|出演日|公演日|イベント日|日時)】\s*([^\s【]{4,30})/,
    /■\s*(?:日時|出演日|開催日|発売日)[：:]\s*([^\s■]{4,30})/,
  ];
  let eventDate: string | null = null;
  for (const pat of datePatterns) {
    const m = text.match(pat);
    if (m) {
      eventDate = parseJapaneseOrIsoDate(m[1], fallbackYear);
      if (eventDate) break;
    }
  }

  // 公式SCHEDULE詳細ページのヘッダー表記（例: "12.23 WED.2026"）からの補完抽出
  if (!eventDate) {
    const schedHeader = text.match(
      /\b(\d{1,2})\.(\d{1,2})\s+(?:MON|TUE|WED|THU|FRI|SAT|SUN)\.(\d{4})\b/i
    );
    if (schedHeader) {
      const m = schedHeader[1].padStart(2, "0");
      const d = schedHeader[2].padStart(2, "0");
      eventDate = `${schedHeader[3]}-${m}-${d}`;
    }
  }

  const timeMatch = text.match(
    /【時\s*間】\s*([^\n【]{3,40}?)(?=\s*(?:【|番組HP|公式HP|イベント公式|BACK|https?:|$))/
  );
  const broadcastTime = timeMatch
    ? sanitizeExternalText(timeMatch[1], 40)
    : null;

  const stationMatch = text.match(/【(?:放送局|出版社)】\s*([^\s【]{2,30})/);
  const station = stationMatch
    ? sanitizeExternalText(stationMatch[1], 40)
    : null;

  const venueMatch = text.match(
    /【会\s*場】\s*([^\n【]{2,40}?)(?=\s*(?:【|イベント公式|BACK|https?:|$))/
  );
  const venue = venueMatch ? sanitizeExternalText(venueMatch[1], 40) : null;

  const castMatch = text.match(/【出\s*演】\s*([^\n【]{2,60}?)(?=\s*(?:【|番組HP|公式HP|公式X|イベント公式|BACK|https?:|$))/);
  const cast = castMatch ? sanitizeExternalText(castMatch[1], 80) : null;

  const parts: string[] = [];
  if (eventDate) {
    parts.push(`放送・開催日: ${eventDate}${broadcastTime ? `（${broadcastTime}）` : ""}`);
  }
  if (station) parts.push(`放送局・媒体: ${station}`);
  if (venue) parts.push(`会場: ${venue}`);
  if (cast) parts.push(`出演: ${cast}`);

  const bodySummary =
    parts.length > 0
      ? `＝LOVE公式サイト発表（${fallbackPublishedAt}）。${parts.join("／")}。詳細は公式出典ページをご確認ください。`
      : `＝LOVE公式サイト発表（${fallbackPublishedAt}）。詳細は公式出典ページをご確認ください。`;

  return {
    eventDate,
    broadcastTime,
    station,
    cast,
    bodySummary,
  };
}

/**
 * 1. ＝LOVE公式 NEWS 取得（ページネーション対応: lookbackDays を網羅するため最大3ページ取得）
 */
export async function fetchEqualLoveNews(
  maxDetailFetches = 18,
  referenceDate: Date = new Date(),
  lookbackDays = 14,
  maxPages = 3
): Promise<SourceFetchResult> {
  try {
    const allEntries: Array<{ title: string; url: string; publishedAt: string }> = [];
    const seenEntryUrls = new Set<string>();
    let pagesFetched = 0;

    for (let page = 1; page <= maxPages; page++) {
      const pageUrl =
        page === 1
          ? "https://equal-love.jp/news/"
          : `https://equal-love.jp/news/?page=${page}`;
      if (page > 1) {
        await sleep(REQUEST_INTERVAL_MS);
      }

      const resp = await axios.get<string>(pageUrl, {
        timeout: HTTP_TIMEOUT_MS,
        headers: { "User-Agent": USER_AGENT },
      });

      const { entries, structureWarning } = parseEqualLoveNewsListHtml(resp.data);
      if (page === 1 && structureWarning) {
        return {
          sourceKind: "equal_love_news",
          sourceLabel: "＝LOVE公式NEWS",
          status: "structure_warning",
          fetchedCount: 0,
          filteredCount: 0,
          message: structureWarning,
          items: [],
          excludedItems: [],
          pagesFetched: 1,
          oldestPublishedAt: null,
        };
      }
      pagesFetched++;
      if (entries.length === 0) break;

      let addedThisPage = 0;
      for (const e of entries) {
        if (seenEntryUrls.has(e.url)) continue;
        seenEntryUrls.add(e.url);
        allEntries.push(e);
        addedThisPage++;
      }
      if (addedThisPage === 0) break;

      // このページの最古記事が lookbackDays を超えていれば次ページは不要
      const oldestOnPage = entries[entries.length - 1]?.publishedAt;
      if (oldestOnPage && !isWithinLookbackWindow(oldestOnPage, referenceDate, lookbackDays)) {
        break;
      }
    }

    const items: RawFetchedItem[] = [];
    const excludedItems: ExcludedSourceItem[] = [];
    let detailFetched = 0;

    for (const entry of allEntries) {
      const assessment = classifyRelevance(entry.title);
      if (assessment.score <= 0) {
        excludedItems.push({
          title: entry.title,
          sourceUrl: entry.url,
          sourceKind: "equal_love_news",
          publishedAt: entry.publishedAt,
          eventDate: null,
          subjectScope: assessment.subjectScope,
          relevanceScore: assessment.score,
          reasonCategory: "関連性不足",
          reasonDetail: assessment.reason,
        });
        continue;
      }

      // 期間外の過去記事は詳細ページへの無駄なアクセスを省いて追跡記録へ
      if (!isWithinLookbackWindow(entry.publishedAt, referenceDate, lookbackDays)) {
        excludedItems.push({
          title: entry.title,
          sourceUrl: entry.url,
          sourceKind: "equal_love_news",
          publishedAt: entry.publishedAt,
          eventDate: null,
          subjectScope: assessment.subjectScope,
          relevanceScore: assessment.score,
          reasonCategory: "期間外",
          reasonDetail: `発表日(${entry.publishedAt})が収集対象期間（過去${lookbackDays}日）外のため除外`,
        });
        continue;
      }

      let eventDate: string | null = null;
      let summary = `＝LOVE公式サイト発表（${entry.publishedAt}）：${entry.title}。詳細は公式出典ページをご確認ください。`;
      let station: string | null = null;
      let directSourceVerified = false;

      if (detailFetched < maxDetailFetches) {
        try {
          await sleep(REQUEST_INTERVAL_MS);
          const detailResp = await axios.get<string>(entry.url, {
            timeout: HTTP_TIMEOUT_MS,
            headers: { "User-Agent": USER_AGENT },
          });
          if (detailResp.status === 200 && typeof detailResp.data === "string") {
            const detail = parseEqualLoveNewsDetailHtml(
              detailResp.data,
              entry.publishedAt
            );
            eventDate = detail.eventDate;
            summary = detail.bodySummary;
            station = detail.station;
            directSourceVerified = true;
            detailFetched++;
          }
        } catch {
          // 詳細取得失敗時は出典直接確認未了として公開保留扱い
          directSourceVerified = false;
        }
      }

      const category = inferCategory(entry.title, summary, "＝LOVE Official");
      const contentType = inferContentType(category, entry.url, entry.title);
      const sourceName = station
        ? `${station} / ＝LOVE Official`
        : "＝LOVE Official";

      items.push({
        title: entry.title,
        sourceUrl: entry.url,
        sourceName,
        sourceKind: "equal_love_news",
        publishedAt: entry.publishedAt,
        eventDate,
        summary,
        category,
        contentType,
        tags: buildTags(entry.title, summary, category),
        verificationStatus: directSourceVerified ? "verified" : "needs_verification",
        directSourceVerified,
        verificationNotes: directSourceVerified
          ? `＝LOVE公式サイトの一次情報（一覧＋詳細ページ直接取得）で確認済み（区分: ${assessment.subjectScope === "shoko_personal" ? "瀧脇笙古本人" : "＝LOVE全体"}）`
          : "＝LOVE公式詳細ページの直接確認が完了しなかったため公開保留",
        evidenceUrls: [entry.url],
        relevanceScore: assessment.score,
        subjectScope: assessment.subjectScope,
      });
    }

    const oldestPublishedAt =
      allEntries.length > 0 ? allEntries[allEntries.length - 1].publishedAt : null;

    return {
      sourceKind: "equal_love_news",
      sourceLabel: "＝LOVE公式NEWS",
      status: "ok",
      fetchedCount: allEntries.length,
      filteredCount: items.length,
      message: `${pagesFetched}ページ計${allEntries.length}件取得（最古: ${oldestPublishedAt ?? "-"}）、対象候補${items.length}件・事前除外${excludedItems.length}件`,
      items,
      excludedItems,
      pagesFetched,
      oldestPublishedAt,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      sourceKind: "equal_love_news",
      sourceLabel: "＝LOVE公式NEWS",
      status: "error",
      fetchedCount: 0,
      filteredCount: 0,
      message: `取得失敗: ${msg}`,
      items: [],
      excludedItems: [],
    };
  }
}

/**
 * 1-B. ＝LOVE公式 SCHEDULE 一覧HTMLの純粋パーサー（テスト可能）
 */
export function parseEqualLoveScheduleListHtml(html: string): {
  entries: Array<{ title: string; url: string }>;
  structureWarning: string | null;
} {
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const entries: Array<{ title: string; url: string }> = [];

  $("a[href*='/schedule/detail/']").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    const url = href.startsWith("http")
      ? href
      : `https://equal-love.jp${href.startsWith("/") ? href : `/${href}`}`;
    const norm = normalizeUrl(url);
    if (seen.has(norm)) return;

    const rawText = sanitizeExternalText($(el).text(), 220);
    const cleanTitle = rawText
      .replace(/^(メディア|リリース|ライブ\/イベント|お知らせ|グッズ)\s*/i, "")
      .trim();

    if (cleanTitle.length >= 4) {
      seen.add(norm);
      entries.push({ title: cleanTitle, url: norm });
    }
  });

  if (entries.length === 0) {
    return {
      entries: [],
      structureWarning:
        "＝LOVE公式SCHEDULE一覧から /schedule/detail/ リンクを1件も抽出できませんでした（HTML構造変更の可能性あり）",
    };
  }

  return { entries, structureWarning: null };
}

/**
 * 1-B. ＝LOVE公式 SCHEDULE 取得（詳細ページを直接検証して一次確認）
 */
export async function fetchEqualLoveSchedule(
  referenceDate: Date = new Date(),
  maxDetailFetches = 25
): Promise<SourceFetchResult> {
  const scheduleUrl = "https://equal-love.jp/schedule/";
  const refDateStr = formatJstDate(referenceDate);
  try {
    const resp = await axios.get<string>(scheduleUrl, {
      timeout: HTTP_TIMEOUT_MS,
      headers: { "User-Agent": USER_AGENT },
    });

    const { entries, structureWarning } = parseEqualLoveScheduleListHtml(resp.data);
    if (structureWarning) {
      return {
        sourceKind: "equal_love_schedule",
        sourceLabel: "＝LOVE公式SCHEDULE",
        status: "structure_warning",
        fetchedCount: 0,
        filteredCount: 0,
        message: structureWarning,
        items: [],
        excludedItems: [],
      };
    }

    const items: RawFetchedItem[] = [];
    const excludedItems: ExcludedSourceItem[] = [];
    let detailFetched = 0;

    for (const entry of entries) {
      // 定例レギュラーや他メンバー単独を先に除外して過剰アクセスを防ぐ
      const assessment = classifyRelevance(entry.title);
      if (assessment.score <= 0) {
        excludedItems.push({
          title: entry.title,
          sourceUrl: entry.url,
          sourceKind: "equal_love_schedule",
          publishedAt: null,
          eventDate: null,
          subjectScope: assessment.subjectScope,
          relevanceScore: assessment.score,
          reasonCategory: "関連性不足",
          reasonDetail: assessment.reason,
        });
        continue;
      }
      if (detailFetched >= maxDetailFetches) break;

      let eventDate: string | null = null;
      let station: string | null = null;
      let summary = "";
      let directSourceVerified = false;

      try {
        await sleep(REQUEST_INTERVAL_MS);
        const detailResp = await axios.get<string>(entry.url, {
          timeout: HTTP_TIMEOUT_MS,
          headers: { "User-Agent": USER_AGENT },
        });
        if (detailResp.status === 200 && typeof detailResp.data === "string") {
          const detail = parseEqualLoveNewsDetailHtml(detailResp.data, refDateStr);
          eventDate = detail.eventDate;
          station = detail.station;

          // 公式スケジュール詳細に表紙や特記文がある場合は事実のみ抽出
          const $d = cheerio.load(detailResp.data);
          $d("script, style, header, footer, nav").remove();
          const detailText = sanitizeExternalText($d.root().text(), 1500);
          const coverNote = detailText.includes("表紙を務め")
            ? "＝LOVEが表紙を担当。"
            : "";

          const parts: string[] = [];
          if (eventDate) {
            parts.push(
              `放送・発売日: ${eventDate}${detail.broadcastTime ? `（${detail.broadcastTime}）` : ""}`
            );
          }
          if (station) parts.push(`放送局・出版社: ${station}`);
          if (detail.cast) parts.push(`出演: ${detail.cast}`);

          summary = `＝LOVE公式スケジュール掲載。${coverNote}${parts.join("／")}。詳細は公式出典ページをご確認ください。`;
          directSourceVerified = Boolean(eventDate);
          detailFetched++;
        }
      } catch {
        directSourceVerified = false;
      }

      if (!eventDate) {
        excludedItems.push({
          title: entry.title,
          sourceUrl: entry.url,
          sourceKind: "equal_love_schedule",
          publishedAt: refDateStr,
          eventDate: null,
          subjectScope: assessment.subjectScope,
          relevanceScore: assessment.score,
          reasonCategory: "期間外",
          reasonDetail: "公式スケジュール詳細から開催日・発売日を特定できなかったため除外",
        });
        continue;
      }

      const isMagazine =
        entry.title.includes("号") ||
        entry.title.includes("FLASH") ||
        entry.title.includes("美的") ||
        entry.title.includes("小学館") ||
        entry.title.includes("光文社");
      const category = isMagazine
        ? "ニュース"
        : inferCategory(entry.title, summary, "＝LOVE Official");
      const contentType = isMagazine
        ? "magazine"
        : inferContentType(category, entry.url, entry.title);
      const sourceName = station
        ? `${station} / ＝LOVE Official`
        : "＝LOVE Official";

      items.push({
        title: entry.title,
        sourceUrl: entry.url,
        sourceName,
        sourceKind: "equal_love_schedule",
        publishedAt: refDateStr,
        eventDate,
        summary,
        category,
        contentType,
        tags: buildTags(entry.title, summary, category),
        verificationStatus: directSourceVerified ? "verified" : "needs_verification",
        directSourceVerified,
        verificationNotes: directSourceVerified
          ? `＝LOVE公式SCHEDULE詳細ページを直接取得し一次情報で確認済み（区分: ${assessment.subjectScope === "shoko_personal" ? "瀧脇笙古本人" : "＝LOVE全体"}）`
          : "公式SCHEDULE詳細ページの直接確認未了のため公開保留",
        evidenceUrls: [entry.url],
        relevanceScore: assessment.score,
        subjectScope: assessment.subjectScope,
      });
    }

    return {
      sourceKind: "equal_love_schedule",
      sourceLabel: "＝LOVE公式SCHEDULE",
      status: "ok",
      fetchedCount: entries.length,
      filteredCount: items.length,
      message: `スケジュール${entries.length}件中、対象候補${items.length}件・事前除外${excludedItems.length}件を抽出`,
      items,
      excludedItems,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      sourceKind: "equal_love_schedule",
      sourceLabel: "＝LOVE公式SCHEDULE",
      status: "error",
      fetchedCount: 0,
      filteredCount: 0,
      message: `取得失敗: ${msg}`,
      items: [],
      excludedItems: [],
    };
  }
}

/**
 * 2. ＝LOVE公式 YouTube RSS（APIキー不要・公式公開フィード）
 */
export function parseYouTubeRssXml(xml: string): {
  items: RawFetchedItem[];
  excludedItems: ExcludedSourceItem[];
  totalEntries: number;
  structureWarning: string | null;
} {
  const $ = cheerio.load(xml, { xmlMode: true });
  const entries = $("entry");
  if (entries.length === 0) {
    return {
      items: [],
      excludedItems: [],
      totalEntries: 0,
      structureWarning:
        "YouTube公式RSSから <entry> を抽出できませんでした（フィード構造変更の可能性あり）",
    };
  }

  const items: RawFetchedItem[] = [];
  const excludedItems: ExcludedSourceItem[] = [];
  entries.each((_, el) => {
    const videoId = $(el).find("yt\\:videoId, videoId").text().trim();
    const title = sanitizeExternalText($(el).find("title").text(), 200);
    const publishedRaw = $(el).find("published").text().trim();
    const publishedAt = parseJapaneseOrIsoDate(publishedRaw);
    if (!videoId || !title || !publishedAt) return;

    const url = `https://www.youtube.com/watch?v=${videoId}`;
    const assessment = classifyRelevance(title);
    if (assessment.score <= 0) {
      excludedItems.push({
        title,
        sourceUrl: url,
        sourceKind: "youtube_official_rss",
        publishedAt,
        eventDate: publishedAt,
        subjectScope: assessment.subjectScope,
        relevanceScore: assessment.score,
        reasonCategory: "関連性不足",
        reasonDetail: assessment.reason,
      });
      return;
    }

    items.push({
      title,
      sourceUrl: url,
      sourceName: "＝LOVE（イコールラブ）公式チャンネル",
      sourceKind: "youtube_official_rss",
      publishedAt,
      eventDate: publishedAt,
      summary: `＝LOVE公式YouTubeチャンネルで公開された公式動画（公開日: ${publishedAt}）。`,
      category: "YouTube",
      contentType: "youtube",
      tags: buildTags(title, "", "YouTube"),
      verificationStatus: "verified",
      directSourceVerified: true,
      verificationNotes: `＝LOVE公式YouTubeチャンネルRSS（一次公開フィード）から取得（区分: ${assessment.subjectScope === "shoko_personal" ? "瀧脇笙古本人" : "＝LOVE全体"}）`,
      evidenceUrls: [url],
      relevanceScore: assessment.score,
      subjectScope: assessment.subjectScope,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      youtubeUrl: url,
      videoId,
    });
  });

  return {
    items,
    excludedItems,
    totalEntries: entries.length,
    structureWarning: null,
  };
}

export async function fetchOfficialYouTubeRss(): Promise<SourceFetchResult> {
  const feedUrl =
    "https://www.youtube.com/feeds/videos.xml?channel_id=UCv7VutirxDn3RWIJXI68n_A";
  try {
    const resp = await axios.get<string>(feedUrl, {
      timeout: HTTP_TIMEOUT_MS,
      headers: { "User-Agent": USER_AGENT },
    });
    const { items, excludedItems, totalEntries, structureWarning } =
      parseYouTubeRssXml(resp.data);
    if (structureWarning) {
      return {
        sourceKind: "youtube_official_rss",
        sourceLabel: "＝LOVE公式YouTube RSS",
        status: "structure_warning",
        fetchedCount: 0,
        filteredCount: 0,
        message: structureWarning,
        items: [],
        excludedItems: [],
      };
    }
    return {
      sourceKind: "youtube_official_rss",
      sourceLabel: "＝LOVE公式YouTube RSS",
      status: "ok",
      fetchedCount: totalEntries,
      filteredCount: items.length,
      message: `公式YouTube RSS ${totalEntries}件中、対象動画${items.length}件・除外${excludedItems.length}件`,
      items,
      excludedItems,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      sourceKind: "youtube_official_rss",
      sourceLabel: "＝LOVE公式YouTube RSS",
      status: "error",
      fetchedCount: 0,
      filteredCount: 0,
      message: `取得失敗: ${msg}`,
      items: [],
      excludedItems: [],
    };
  }
}

/**
 * 3. Google News 公開RSS（「瀧脇笙古」関連報道・二次情報）
 * ※二次報道は必ず needs_verification（要確認）とし、無確認で公開下書きに含めない
 */
export function parseGoogleNewsRssXml(xml: string): {
  items: RawFetchedItem[];
  structureWarning: string | null;
} {
  const $ = cheerio.load(xml, { xmlMode: true });
  const rssItems = $("item");
  if (rssItems.length === 0) {
    return {
      items: [],
      structureWarning:
        "Google News RSS から <item> を抽出できませんでした（フィード構造変更の可能性あり）",
    };
  }

  const items: RawFetchedItem[] = [];
  rssItems.each((_, el) => {
    const rawTitle = sanitizeExternalText($(el).find("title").text(), 200);
    const link = $(el).find("link").text().trim();
    const pubDateRaw = $(el).find("pubDate").text().trim();
    const sourceTag = sanitizeExternalText($(el).find("source").text(), 80);
    const publishedAt = parseJapaneseOrIsoDate(pubDateRaw);

    if (!rawTitle || !link || !publishedAt) return;
    if (!rawTitle.includes("瀧脇") && !rawTitle.includes("笙古")) return;

    // 末尾の " - 媒体名" を除去
    const cleanTitle = sourceTag
      ? rawTitle.replace(new RegExp(`\\s*-\\s*${sourceTag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "").trim()
      : rawTitle;

    const mentionsSns =
      cleanTitle.includes("インスタ") ||
      cleanTitle.includes("Instagram") ||
      cleanTitle.includes("バブーシュカ") ||
      cleanTitle.includes("X") ||
      cleanTitle.includes("私服") ||
      cleanTitle.includes("ショット");

    const category = inferCategory(cleanTitle, "", sourceTag);
    items.push({
      title: cleanTitle,
      sourceUrl: normalizeUrl(link),
      sourceName: sourceTag || "Web報道（Google News RSS）",
      sourceKind: "google_news_rss",
      publishedAt,
      eventDate: null,
      summary: `${sourceTag || "報道媒体"}による報道（公開日: ${publishedAt}）。二次報道のため、公開前に一次出典（本人公式SNS投稿や公式発表）の確認が必要です。`,
      category,
      contentType: "news",
      tags: buildTags(cleanTitle, "", category),
      verificationStatus: "needs_verification",
      verificationNotes: mentionsSns
        ? "SNS発の報道記事のため、本人公式Instagram/Xの該当投稿を運営者が目視確認したうえで公開可否を判断してください（自動公開下書きには未反映）"
        : "二次報道RSSからの検出のため、一次出典確認後に公開可否を判断してください（自動公開下書きには未反映）",
      evidenceUrls: [normalizeUrl(link)],
      relevanceScore: 90,
    });
  });

  return { items, structureWarning: null };
}

export async function fetchGoogleNewsShokoRss(): Promise<SourceFetchResult> {
  const rssUrl =
    "https://news.google.com/rss/search?q=%E7%80%A7%E8%84%87%E7%AC%99%E5%8F%A4&hl=ja&gl=JP&ceid=JP:ja";
  try {
    const resp = await axios.get<string>(rssUrl, {
      timeout: HTTP_TIMEOUT_MS,
      headers: { "User-Agent": USER_AGENT },
    });
    const { items, structureWarning } = parseGoogleNewsRssXml(resp.data);
    if (structureWarning) {
      return {
        sourceKind: "google_news_rss",
        sourceLabel: "Google News RSS（瀧脇笙古）",
        status: "structure_warning",
        fetchedCount: 0,
        filteredCount: 0,
        message: structureWarning,
        items: [],
      };
    }
    return {
      sourceKind: "google_news_rss",
      sourceLabel: "Google News RSS（瀧脇笙古）",
      status: "ok",
      fetchedCount: items.length,
      filteredCount: items.length,
      message: `報道RSSから瀧脇笙古関連記事${items.length}件を検出（全件要確認扱い）`,
      items,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      sourceKind: "google_news_rss",
      sourceLabel: "Google News RSS（瀧脇笙古）",
      status: "error",
      fetchedCount: 0,
      filteredCount: 0,
      message: `取得失敗: ${msg}`,
      items: [],
    };
  }
}

/**
 * 4. ライブドアニュース等の個別指定URL検証用（手動シード・報道確認用）
 * ※本人Instagram直接確認ができないSNS引用報道は必ず needs_verification とする
 */
export async function fetchManualSeedUrl(
  url: string
): Promise<RawFetchedItem | null> {
  const norm = normalizeUrl(url);
  try {
    const resp = await axios.get<string>(norm, {
      timeout: HTTP_TIMEOUT_MS,
      headers: { "User-Agent": USER_AGENT },
    });
    const $ = cheerio.load(resp.data);
    const rawTitle = sanitizeExternalText(
      $("h1").first().text() || $("title").text(),
      200
    ).replace(/\s*-\s*ライブドアニュース$/, "");
    const pageText = sanitizeExternalText($.root().text(), 1500);
    const publishedAt =
      parseJapaneseOrIsoDate(pageText) ||
      new Date().toISOString().slice(0, 10);

    const hasDirectInstagramPost = /https?:\/\/(?:www\.)?instagram\.com\/(?:p|reel)\/[a-zA-Z0-9_-]+/.test(
      resp.data
    );
    const mediaMatch = pageText.match(
      /スポーツ報知|サンケイスポーツ|日刊スポーツ|スポニチ|デイリースポーツ|モデルプレス|オリコン/
    );
    const sourceName = mediaMatch
      ? `${mediaMatch[0]} / ライブドアニュース`
      : "ライブドアニュース";

    return {
      title: rawTitle || "報道記事候補",
      sourceUrl: norm,
      sourceName,
      sourceKind: "manual_seed",
      publishedAt,
      eventDate: null,
      summary: `${sourceName}掲載（${publishedAt}）。Instagram投稿を引用した報道記事のため、本人公式Instagramの該当投稿を確認できた場合のみ公開候補として承認してください。`,
      category: "ニュース",
      contentType: "news",
      tags: buildTags(rawTitle, pageText, "ニュース"),
      verificationStatus: hasDirectInstagramPost
        ? "verified"
        : "needs_verification",
      verificationNotes: hasDirectInstagramPost
        ? "記事内にInstagram直接投稿URLを確認"
        : "報道記事は確認済みだが、本人公式Instagramの直接投稿URLを正規の非ログイン取得で確認できなかったため「要確認（公開保留）」として管理（公開用データ未反映）",
      evidenceUrls: [norm],
      relevanceScore: 92,
    };
  } catch {
    return null;
  }
}
