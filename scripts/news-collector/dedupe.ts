import type { LinkItem } from "../../src/types/blog";
import type { DuplicateDecision, NewsCandidate, RawFetchedItem } from "./types";
import {
  calculateTitleSimilarity,
  extractEventSignatureTokens,
  extractSourceArticleId,
  isWithinLookbackWindow,
  normalizeUrl,
  parseJapaneseOrIsoDate,
} from "./utils";

interface IndexedRecord {
  id: string;
  title: string;
  publishedAt: string;
  eventDate: string | null;
  normalizedUrl: string;
  sourceArticleId: string | null;
  eventTokens: string[];
  origin: "published" | "candidate";
}

function diffDays(dateA: string, dateB: string): number {
  const msA = new Date(`${dateA}T00:00:00+09:00`).getTime();
  const msB = new Date(`${dateB}T00:00:00+09:00`).getTime();
  if (Number.isNaN(msA) || Number.isNaN(msB)) return 9999;
  return Math.abs(msA - msB) / (24 * 60 * 60 * 1000);
}

/**
 * 既存公開記事のタイトル・説明文から放送日・開催日・発売日を抽出する
 * （別放送回や別日程のイベントを誤って続報判定しないために必須）
 */
function extractEventDateFromPublishedItem(item: LinkItem): string | null {
  const combined = `${item.title} ${item.description || ""}`;
  const fallbackYear =
    parseInt(item.publishedDate?.slice(0, 4) || "", 10) || item.year || undefined;

  const patterns = [
    /(?:放送・開催日|放送・発売日|放送日|開催日|出演日|発売日)\s*[：:]\s*([^\s／。（(]{4,25})/,
    /(\d{4}年\d{1,2}月\d{1,2}日)(?:（[月火水木金土日]）|\([月火水木金土日]\))?(?:\s*[0-9:：〜～\-ー]+)?\s*(?:放送|開催|出演|発売|生出演|生放送)/,
    /(\d{1,2}月\d{1,2}日)(?:（[月火水木金土日]）|\([月火水木金土日]\))?(?:\s*[0-9:：〜～\-ー]+)?\s*(?:放送|開催|出演|発売|生出演|生放送)/,
  ];

  for (const pat of patterns) {
    const m = combined.match(pat);
    if (m) {
      const parsed = parseJapaneseOrIsoDate(m[1], fallbackYear);
      if (parsed) return parsed;
    }
  }
  return null;
}

// 1回限りではなく複数回・複数企画がある番組シリーズ名（これ単体の一致で別日程を続報扱いしない）
const RECURRING_SERIES_TOKENS = new Set([
  "cdtv",
  "ミュージックステーション",
  "mステ",
  "プロ野球ニュース",
  "bay☆スタ",
]);

// 同一イベント性を強く示す単発特番・固有イベントトークン
const SINGLE_EVENT_TOKENS = new Set([
  "ミラクル9",
  "今年イチバン聴いた歌",
  "バブーシュカ",
  "アド街ック天国",
  "venue101",
  "fns歌謡祭",
  "ベストアーティスト",
  "相川七瀬",
  "beyondkyun",
  "美的",
  "flash",
  "紅白歌合戦",
  "superlive",
]);

/**
 * 既存公開記事 (mockData.ts) と 既存候補台帳 (newsCandidates.json) の検索インデックスを構築
 */
export class DuplicateDetector {
  private readonly records: IndexedRecord[] = [];
  private readonly urlMap = new Map<string, IndexedRecord>();
  private readonly sourceIdMap = new Map<string, IndexedRecord>();

  constructor(
    publishedItems: LinkItem[],
    existingCandidates: NewsCandidate[]
  ) {
    for (const item of publishedItems) {
      const urls = [item.sourceURL, item.youtubeURL].filter(
        (u): u is string => Boolean(u && u.trim())
      );
      const primaryUrl = urls[0] ? normalizeUrl(urls[0]) : "";
      const sourceArticleId =
        (item.videoId ? `youtube:${item.videoId}` : null) ||
        (primaryUrl ? extractSourceArticleId(primaryUrl) : null);

      const rec: IndexedRecord = {
        id: item.id,
        title: item.title,
        publishedAt: item.publishedDate,
        eventDate: extractEventDateFromPublishedItem(item),
        normalizedUrl: primaryUrl,
        sourceArticleId,
        eventTokens: extractEventSignatureTokens(
          `${item.title} ${item.description || ""}`
        ),
        origin: "published",
      };
      this.records.push(rec);

      for (const rawUrl of urls) {
        const nu = normalizeUrl(rawUrl);
        if (nu && !this.urlMap.has(nu)) this.urlMap.set(nu, rec);
        const sid = extractSourceArticleId(nu);
        if (sid && !this.sourceIdMap.has(sid)) this.sourceIdMap.set(sid, rec);
      }
      if (sourceArticleId && !this.sourceIdMap.has(sourceArticleId)) {
        this.sourceIdMap.set(sourceArticleId, rec);
      }
    }

    for (const cand of existingCandidates) {
      this.addCandidateToIndex(cand);
    }
  }

  public addCandidateToIndex(cand: NewsCandidate): void {
    const nu = normalizeUrl(cand.sourceUrl);
    const sid = cand.sourceArticleId || extractSourceArticleId(nu);
    const rec: IndexedRecord = {
      id: cand.articleId,
      title: cand.title,
      publishedAt: cand.publishedAt,
      eventDate: cand.eventDate,
      normalizedUrl: nu,
      sourceArticleId: sid,
      eventTokens: extractEventSignatureTokens(`${cand.title} ${cand.summary}`),
      origin: "candidate",
    };
    this.records.push(rec);
    if (nu && !this.urlMap.has(nu)) this.urlMap.set(nu, rec);
    if (sid && !this.sourceIdMap.has(sid)) this.sourceIdMap.set(sid, rec);
  }

  /**
   * 取得したアイテムを「新規 / 既存記事の続報(更新候補) / 重複 / 過去記事除外」に分類する
   */
  public classify(
    item: RawFetchedItem,
    referenceDate: Date,
    lookbackDays: number,
    scheduleForwardDays = 31
  ): DuplicateDecision {
    // 0. 過去記事の誤登録防止
    if (item.sourceKind === "equal_love_schedule") {
      // 公式スケジュールは eventDate が今日〜今後 scheduleForwardDays 日以内の予定のみ対象
      if (!item.eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(item.eventDate)) {
        return {
          kind: "stale_past",
          duplicateOf: null,
          reason: "公式スケジュールでイベント日が特定できないため除外",
        };
      }
      const eventMs = new Date(`${item.eventDate}T23:59:59+09:00`).getTime();
      const nowMs = referenceDate.getTime();
      const maxFutureMs = nowMs + scheduleForwardDays * 24 * 60 * 60 * 1000;
      if (eventMs < nowMs || eventMs > maxFutureMs) {
        return {
          kind: "stale_past",
          duplicateOf: null,
          reason: `スケジュール開催日(${item.eventDate})が対象範囲（今日〜${scheduleForwardDays}日後）外のため除外`,
        };
      }
    } else if (!isWithinLookbackWindow(item.publishedAt, referenceDate, lookbackDays)) {
      return {
        kind: "stale_past",
        duplicateOf: null,
        reason: `発表日(${item.publishedAt})が収集対象期間（過去${lookbackDays}日）外のため除外`,
      };
    }

    const nu = normalizeUrl(item.sourceUrl);
    const sid = extractSourceArticleId(nu);

    // 1. 正規化URLの完全一致
    const byUrl = nu ? this.urlMap.get(nu) : undefined;
    if (byUrl) {
      return {
        kind: "duplicate",
        duplicateOf: byUrl.id,
        reason: `正規化URL一致 (${byUrl.origin}: ${byUrl.id})`,
      };
    }

    // 2. 出典記事IDの一致（例: equal-love-news:12530, youtube:xxxx）
    const bySourceId = sid ? this.sourceIdMap.get(sid) : undefined;
    if (bySourceId) {
      return {
        kind: "duplicate",
        duplicateOf: bySourceId.id,
        reason: `出典記事ID一致 (${sid} -> ${bySourceId.id})`,
      };
    }

    // 3. 類似タイトル・同一イベントの検出
    const itemTokens = extractEventSignatureTokens(
      `${item.title} ${item.summary}`
    );

    for (const rec of this.records) {
      // 大きく時期が離れた別年の同番組（例: 2025年と2026年）は除外
      const dayGap = diffDays(item.publishedAt, rec.publishedAt);
      if (dayGap > 60) continue;

      // 双方の放送日・開催日が確定しており、2日以上離れている場合は別放送回・別イベントと判定
      const bothHaveEventDates = Boolean(item.eventDate && rec.eventDate);
      const eventDateGap =
        bothHaveEventDates && item.eventDate && rec.eventDate
          ? diffDays(item.eventDate, rec.eventDate)
          : null;
      if (eventDateGap !== null && eventDateGap >= 2) {
        continue;
      }

      const titleSim = calculateTitleSimilarity(item.title, rec.title);
      const sharedTokens = itemTokens.filter((t) =>
        rec.eventTokens.includes(t)
      );

      const hasSameEventDate = eventDateGap !== null && eventDateGap <= 1;
      const hasSingleEventToken = sharedTokens.some((t) =>
        SINGLE_EVENT_TOKENS.has(t)
      );
      const onlyRecurringSeriesToken =
        sharedTokens.length > 0 &&
        sharedTokens.every((t) => RECURRING_SERIES_TOKENS.has(t));

      // 同一話題の強い一致（タイトル高類似、またはイベント固有名詞一致）
      const isStrongTitleMatch = titleSim >= 0.58;
      const isSameEventMatch =
        sharedTokens.length > 0 &&
        (onlyRecurringSeriesToken
          ? // シリーズ番組名だけの一致では、同日イベントまたは高類似タイトルのみ同一イベントとみなす
            hasSameEventDate || titleSim >= 0.52
          : titleSim >= 0.30 ||
            dayGap <= 3 ||
            hasSameEventDate ||
            hasSingleEventToken);

      if (!isStrongTitleMatch && !isSameEventMatch) continue;

      // 公式スケジュールは既存NEWSの別ページであることが多いため、同一イベントなら続報ではなく重複として扱う
      if (item.sourceKind === "equal_love_schedule") {
        return {
          kind: "duplicate",
          duplicateOf: rec.id,
          reason: `公式スケジュールが既存記事(${rec.id})と同一イベントのため重複除外`,
        };
      }

      // 候補台帳（未公開）に既に同じ話題がある場合は重複として1件に集約
      if (rec.origin === "candidate") {
        return {
          kind: "duplicate",
          duplicateOf: rec.id,
          reason: `既存候補と同一話題 (類似度=${titleSim.toFixed(2)}, tokens=[${sharedTokens.join(",")}])`,
        };
      }

      // 公開済み記事と同一イベントで、今回の発表日が既存より新しい場合は「続報・更新候補」
      if (item.publishedAt > rec.publishedAt) {
        return {
          kind: "update_candidate",
          duplicateOf: rec.id,
          reason: `公開済み記事(${rec.id}, ${rec.publishedAt}${rec.eventDate ? `, 開催日:${rec.eventDate}` : ""})の続報・更新候補 (類似度=${titleSim.toFixed(2)}, tokens=[${sharedTokens.join(",")}])`,
        };
      }

      // 公開済み記事と同日以前なら重複
      return {
        kind: "duplicate",
        duplicateOf: rec.id,
        reason: `公開済み記事と類似・同一イベント (類似度=${titleSim.toFixed(2)}, target=${rec.id})`,
      };
    }

    return {
      kind: "new",
      duplicateOf: null,
      reason: "新規記事候補",
    };
  }
}

