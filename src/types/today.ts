import type { LinkItem } from "@/types/blog";

export type TodayAppearanceScope = "solo" | "group" | "other";

export type TodayVerificationStatus = "verified" | "pending";

export type TodayItemCategory =
  | "tv"
  | "radio"
  | "live"
  | "event"
  | "magazine"
  | "release"
  | "news"
  | "youtube"
  | "other";

export type DeadlineStatus = "open" | "closed" | "none";

/**
 * しょこらTODAY 正規化スケジュール・ニュース項目
 * - publishedAt（公開日時）と eventStartAt（開催開始日時）を厳格に区別
 * - 存在しない日時は補完せず null のまま保持
 */
export interface TodayNormalizedItem {
  id: string;
  title: string;
  summary: string;
  /** 記事・公式情報の公開日時（ISO または YYYY-MM-DD） */
  publishedAt: string | null;
  /** イベント・放送・発売の開始日時（ISO +09:00）。未確認なら null */
  eventStartAt: string | null;
  /** イベント・放送の終了日時（ISO +09:00）。未確認なら null（推測補完しない） */
  eventEndAt: string | null;
  /** 開始時刻（HH:mm）が確認できているか（日付のみの場合は false） */
  hasExplicitStartTime: boolean;
  /** 終了日時不明時に使用する種別ごとの表示期限（ISO +09:00）。eventEndAt とは分離 */
  displayUntilAt: string | null;
  /** チケット申込・応募などの受付期限（ISO +09:00）。開催日時とは別管理 */
  deadlineAt: string | null;
  /** 最終確認日時 */
  verifiedAt: string;
  /** 公式出典URL */
  sourceUrl: string;
  /** 放送局・開催場所・出版社・出典名 */
  venueOrMedia: string;
  /** 出演対象区分（本人出演 / ＝LOVE全体 / その他） */
  appearanceScope: TodayAppearanceScope;
  /** 出演表記ラベル（公式表記を維持） */
  appearanceLabel: string;
  /** 検証状態 */
  verificationStatus: TodayVerificationStatus;
  /** カテゴリ */
  category: TodayItemCategory;
  /** 元データカテゴリ表示名 */
  categoryLabel: string;
  /** サムネイルURL */
  thumbnailUrl: string;
  /** YouTube動画ID（ある場合） */
  videoId?: string;
  /** 元LinkItem参照 */
  raw: LinkItem;
}

export interface OnThisDayResult {
  /** 同月日（MM-DD）に完全一致した過去記録か、代替の同月/直近記録か */
  mode: "exact" | "nearby" | "empty";
  /** 表示用セクションサブタイトル（誤認防止のため明確に区別） */
  sectionLabel: string;
  /** 対象月日（例: 12月16日） */
  targetMonthDayLabel: string;
  items: TodayNormalizedItem[];
}

export interface TodayDashboardData {
  /** JST基準日キー（YYYY-MM-DD） */
  jstDateKey: string;
  /** 表示用日付（例: 2026年12月16日（水）） */
  jstDateLabel: string;
  /** 基準ISO時刻（Asia/Tokyo） */
  nowIsoJst: string;
  /** SECTION 01: 今日の笙古ちゃん */
  todayEvents: TodayNormalizedItem[];
  /** SECTION 02: これからの出演・イベント（最大5件） */
  upNextEvents: TodayNormalizedItem[];
  /** SECTION 03: 最新公式ニュース（最大5件） */
  latestNews: TodayNormalizedItem[];
  /** SECTION 04: 今日は何の日？ しょこらの記録 */
  onThisDay: OnThisDayResult;
  /** SECTION 05: 今日のおすすめ（決定論的ローテーション 1〜3件） */
  discoverItems: TodayNormalizedItem[];
}
