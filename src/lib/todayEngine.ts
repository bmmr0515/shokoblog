import type { LinkItem } from "@/types/blog";
import type {
  DeadlineStatus,
  OnThisDayResult,
  TodayAppearanceScope,
  TodayDashboardData,
  TodayItemCategory,
  TodayNormalizedItem,
} from "@/types/today";
import { extractYouTubeVideoId } from "@/lib/youtube";

const JST_TIMEZONE = "Asia/Tokyo";
const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"];

export interface JstDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekdayIndex: number;
  dateKey: string; // YYYY-MM-DD
  monthDayKey: string; // MM-DD
  dateLabel: string; // YYYY年M月D日（曜）
  isoJst: string; // YYYY-MM-DDTHH:mm:ss+09:00
}

/**
 * 任意の Date を Asia/Tokyo 基準のパーツへ分解（サーバー・クライアント完全一致）
 */
export function getJstDateParts(date: Date = new Date()): JstDateParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: JST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const getNum = (type: string) => {
    const val = parts.find((p) => p.type === type)?.value || "0";
    return parseInt(val, 10);
  };

  const year = getNum("year");
  const month = getNum("month");
  const day = getNum("day");
  let hour = getNum("hour");
  if (hour === 24) hour = 0;
  const minute = getNum("minute");
  const second = getNum("second");

  const weekdayShort = parts.find((p) => p.type === "weekday")?.value || "Sun";
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const weekdayIndex = weekdayMap[weekdayShort] ?? 0;

  const pad = (n: number) => String(n).padStart(2, "0");
  const dateKey = `${year}-${pad(month)}-${pad(day)}`;
  const monthDayKey = `${pad(month)}-${pad(day)}`;
  const dateLabel = `${year}年${month}月${day}日（${WEEKDAYS_JA[weekdayIndex]}）`;
  const isoJst = `${dateKey}T${pad(hour)}:${pad(minute)}:${pad(second)}+09:00`;

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekdayIndex,
    dateKey,
    monthDayKey,
    dateLabel,
    isoJst,
  };
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function buildJstIso(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0
): string | null {
  if (!isValidCalendarDate(year, month, day)) return null;
  // 深夜表記（24:00〜29:59など）は翌日へ正規化
  let extraDays = 0;
  let normHour = hour;
  if (normHour >= 24) {
    extraDays = Math.floor(normHour / 24);
    normHour = normHour % 24;
  }
  const baseUtc = new Date(Date.UTC(year, month - 1, day + extraDays));
  const y = baseUtc.getUTCFullYear();
  const m = baseUtc.getUTCMonth() + 1;
  const d = baseUtc.getUTCDate();
  return `${y}-${pad2(m)}-${pad2(d)}T${pad2(normHour)}:${pad2(minute)}:${pad2(second)}+09:00`;
}

export function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url || typeof url !== "string") return false;
  return /^https?:\/\/[^\s]+$/i.test(url.trim());
}

/**
 * 出演区分（本人出演 / グループ全体 / その他）を公式表記に基づき厳格判定
 * グループ全体情報を本人個人出演として誤認させない
 */
export function classifyAppearanceScope(item: LinkItem): {
  scope: TodayAppearanceScope;
  label: string;
} {
  const title = item.title || "";
  const desc = item.description || "";

  // 1. 「※〜」表記（公式サイト標準形式）を最優先判定
  const noteMatch = title.match(/※\s*([^）)』」\n]+)/);
  if (noteMatch) {
    const target = noteMatch[1].trim();
    if (target.includes("瀧脇笙古")) {
      return { scope: "solo", label: `本人出演（${target}）` };
    }
    if (target.includes("＝LOVE") || target.includes("=LOVE")) {
      return { scope: "group", label: "＝LOVE出演（グループ）" };
    }
  }

  // 2. 説明文中の「出演: 〜」表記（自動収集データ標準形式）
  const castMatch = desc.match(/出演[:：]\s*([^／。\n]+)/);
  if (castMatch) {
    const cast = castMatch[1].trim();
    if (cast.includes("瀧脇笙古")) {
      return { scope: "solo", label: `本人出演（${cast}）` };
    }
    if (cast.includes("＝LOVE") || cast.includes("=LOVE")) {
      return { scope: "group", label: "＝LOVE出演（グループ）" };
    }
  }

  // 3. タイトルに個人名が明示されている場合（対談・単独出演・表紙等）
  if (
    title.includes("瀧脇笙古") &&
    !title.startsWith("＝LOVE") &&
    !title.startsWith("=LOVE")
  ) {
    return { scope: "solo", label: "瀧脇笙古 関連" };
  }

  // 4. グループ全体の表記
  if (
    title.includes("＝LOVE") ||
    title.includes("=LOVE") ||
    desc.includes("＝LOVEの出演") ||
    desc.includes("＝LOVEが") ||
    desc.includes("＝LOVE公式サイト") ||
    (item.sourceName || "").includes("＝LOVE") ||
    (item.sourceName || "").includes("=LOVE")
  ) {
    return { scope: "group", label: "＝LOVE（グループ）" };
  }

  if (title.includes("瀧脇笙古") || desc.includes("瀧脇笙古")) {
    return { scope: "solo", label: "瀧脇笙古 関連" };
  }

  return { scope: "other", label: "関連情報" };
}

function mapCategory(item: LinkItem): { category: TodayItemCategory; label: string } {
  const ct = item.contentType;
  const cat = item.category;
  if (ct === "tv" || cat === "テレビ・ラジオ") {
    if (item.title.includes("ラジオ") || item.sourceName.includes("FM") || item.radikoURL) {
      return { category: "radio", label: "ラジオ" };
    }
    return { category: "tv", label: "テレビ" };
  }
  if (ct === "radio") return { category: "radio", label: "ラジオ" };
  if (ct === "magazine" || cat === "掲載" || item.title.includes("発売") && item.title.includes("号")) {
    return { category: "magazine", label: "雑誌・掲載" };
  }
  if (
    cat === "ライブ" ||
    cat === "音楽・ライブ" ||
    item.title.includes("ドーム") ||
    item.title.includes("コンサート") ||
    item.title.includes("LIVE")
  ) {
    return { category: "live", label: "ライブ・公演" };
  }
  if (ct === "event" || cat === "イベント") return { category: "event", label: "イベント" };
  if (ct === "youtube" || cat === "YouTube" || Boolean(item.youtubeURL)) {
    return { category: "youtube", label: "YouTube" };
  }
  if (cat === "公式情報" || ct === "official") return { category: "release", label: "公式情報" };
  if (cat === "ニュース" || ct === "news" || ct === "interview") {
    return { category: "news", label: cat || "ニュース" };
  }
  return { category: "other", label: cat || "その他" };
}

/**
 * 既存LinkItemの説明文・タイトルから、確認可能な「開催日時」「終了日時」「申込締切」を厳密抽出する。
 * - publishedDate（公開日）は絶対に eventStartAt に流用しない。
 * - 推測で開始時刻や終了時刻を補完しない。
 */
export function extractScheduleDatesFromItem(item: LinkItem): {
  eventStartAt: string | null;
  eventEndAt: string | null;
  hasExplicitStartTime: boolean;
  displayUntilAt: string | null;
  deadlineAt: string | null;
} {
  const desc = item.description || "";
  const title = item.title || "";
  let eventStartAt: string | null = null;
  let eventEndAt: string | null = null;
  let hasExplicitStartTime = false;
  let displayUntilAt: string | null = null;
  let deadlineAt: string | null = null;

  // --- A. チケット・応募などの受付期限（deadlineAt）を別フィールドとして抽出 ---
  // 例: 「2026年12月13日（日）23:59まで」「12月13日（日）23:59まで」
  const fullDeadlineMatch = desc.match(
    /(20\d{2})年(\d{1,2})月(\d{1,2})日(?:（[^）]+）|\([^)]+\))?\s*(?:(\d{1,2}):(\d{2}))?\s*まで(?:受付|応募|販売|申込|実施)/
  );
  if (fullDeadlineMatch) {
    const y = parseInt(fullDeadlineMatch[1], 10);
    const m = parseInt(fullDeadlineMatch[2], 10);
    const d = parseInt(fullDeadlineMatch[3], 10);
    const hh = fullDeadlineMatch[4] ? parseInt(fullDeadlineMatch[4], 10) : 23;
    const mm = fullDeadlineMatch[5] ? parseInt(fullDeadlineMatch[5], 10) : 59;
    deadlineAt = buildJstIso(y, m, d, hh, mm, 59);
  } else {
    const shortDeadlineMatch = desc.match(
      /(\d{1,2})月(\d{1,2})日(?:（[^）]+）|\([^)]+\))?\s*(\d{1,2}):(\d{2})\s*まで(?:受付|応募|販売|申込|実施)/
    );
    if (shortDeadlineMatch && item.year) {
      const m = parseInt(shortDeadlineMatch[1], 10);
      const d = parseInt(shortDeadlineMatch[2], 10);
      const hh = parseInt(shortDeadlineMatch[3], 10);
      const mm = parseInt(shortDeadlineMatch[4], 10);
      deadlineAt = buildJstIso(item.year, m, d, hh, mm, 59);
    }
  }

  // --- B. 公式自動収集フォーマット: 「放送・開催日: YYYY-MM-DD（HH:MM〜HH:MM）」 / 「放送・発売日: YYYY-MM-DD」 ---
  const autoDateMatch = desc.match(
    /(?:放送・開催日|放送・発売日|開催日|放送日)[:：]\s*(20\d{2})-(\d{2})-(\d{2})(?:[（(](\d{1,2}):(\d{2})\s*[〜～\-]\s*(\d{1,2}):(\d{2})[）)])?/
  );
  if (autoDateMatch) {
    const y = parseInt(autoDateMatch[1], 10);
    const m = parseInt(autoDateMatch[2], 10);
    const d = parseInt(autoDateMatch[3], 10);
    if (autoDateMatch[4] && autoDateMatch[5]) {
      const sh = parseInt(autoDateMatch[4], 10);
      const sm = parseInt(autoDateMatch[5], 10);
      eventStartAt = buildJstIso(y, m, d, sh, sm, 0);
      hasExplicitStartTime = true;
      if (autoDateMatch[6] && autoDateMatch[7]) {
        const eh = parseInt(autoDateMatch[6], 10);
        const em = parseInt(autoDateMatch[7], 10);
        eventEndAt = buildJstIso(y, m, d, eh, em, 0);
      }
    } else {
      eventStartAt = buildJstIso(y, m, d, 0, 0, 0);
      hasExplicitStartTime = false;
    }
  }

  // --- C. 日本語公式記述フォーマット: 「2026年12月25日（金）16:30〜23:10放送」 ---
  if (!eventStartAt) {
    const jpRangeMatch = desc.match(
      /(20\d{2})年(\d{1,2})月(\d{1,2})日(?:（[^）]+）|\([^)]+\))?\s*(\d{1,2}):(\d{2})\s*[〜～\-]\s*(\d{1,2}):(\d{2})\s*(?:放送|生放送|配信|開催)/
    );
    if (jpRangeMatch) {
      const y = parseInt(jpRangeMatch[1], 10);
      const m = parseInt(jpRangeMatch[2], 10);
      const d = parseInt(jpRangeMatch[3], 10);
      eventStartAt = buildJstIso(
        y,
        m,
        d,
        parseInt(jpRangeMatch[4], 10),
        parseInt(jpRangeMatch[5], 10),
        0
      );
      eventEndAt = buildJstIso(
        y,
        m,
        d,
        parseInt(jpRangeMatch[6], 10),
        parseInt(jpRangeMatch[7], 10),
        0
      );
      hasExplicitStartTime = true;
    }
  }

  // --- D. 複数日開催公演: 「2027年2月24日（水）・25日（木）...開催」「2027年1月19日・20日に開催」 ---
  if (!eventStartAt) {
    const multiDayMatch = desc.match(
      /(20\d{2})年(\d{1,2})月(\d{1,2})日(?:（[^）]+）|\([^)]+\))?[・〜～\-](\d{1,2})日(?:（[^）]+）|\([^)]+\))?[^。]{0,40}開催/
    );
    if (multiDayMatch) {
      const y = parseInt(multiDayMatch[1], 10);
      const m = parseInt(multiDayMatch[2], 10);
      const d1 = parseInt(multiDayMatch[3], 10);
      const d2 = parseInt(multiDayMatch[4], 10);
      // 開演時刻が明示されている場合のみ開始時刻を付与
      const openTimeMatch = desc.match(/開演\s*(\d{1,2}):(\d{2})/);
      if (openTimeMatch) {
        eventStartAt = buildJstIso(
          y,
          m,
          d1,
          parseInt(openTimeMatch[1], 10),
          parseInt(openTimeMatch[2], 10),
          0
        );
        hasExplicitStartTime = true;
      } else {
        eventStartAt = buildJstIso(y, m, d1, 0, 0, 0);
        hasExplicitStartTime = false;
      }
      // 複数日公演の最終日 23:59:59 を表示期限とする（eventEndAt は推測しない）
      displayUntilAt = buildJstIso(y, m, d2, 23, 59, 59);
    }
  }

  // --- E. 単日開催・放送（時刻なし）: 「2026年12月31日（木）放送」「2026年12月31日に開催」 ---
  if (!eventStartAt) {
    const singleDayMatch = desc.match(
      /(20\d{2})年(\d{1,2})月(\d{1,2})日(?:（[^）]+）|\([^)]+\))?(?:に|の)?(?:放送|生放送|開催|生出演|出演決定)/
    );
    if (singleDayMatch) {
      const y = parseInt(singleDayMatch[1], 10);
      const m = parseInt(singleDayMatch[2], 10);
      const d = parseInt(singleDayMatch[3], 10);
      // 「記事公開日」そのもの（例: 「2026年12月5日、公開」）とは混同しないため、放送/開催/出演に限定
      if (!title.includes("公開") && !title.includes("生写真")) {
        eventStartAt = buildJstIso(y, m, d, 0, 0, 0);
        hasExplicitStartTime = false;
      }
    }
  }

  // --- F. 終了日時（eventEndAt）が未確認の場合の明示的な表示期限ルール（displayUntilAt） ---
  // 重要: eventEndAt 自体は null のまま保持し、開催時間を勝手に推測しない。
  if (eventStartAt && !eventEndAt && !displayUntilAt) {
    const startDateKey = eventStartAt.slice(0, 10); // YYYY-MM-DD
    const [sy, sm, sd] = startDateKey.split("-").map((v) => parseInt(v, 10));
    // 当日 23:59:59+09:00 を表示終了境界とする
    displayUntilAt = buildJstIso(sy, sm, sd, 23, 59, 59);
  }

  return {
    eventStartAt,
    eventEndAt,
    hasExplicitStartTime,
    displayUntilAt,
    deadlineAt,
  };
}

/**
 * 既存 LinkItem を TodayNormalizedItem へ変換
 */
export function normalizeLinkItem(item: LinkItem): TodayNormalizedItem | null {
  if (!isSafeHttpUrl(item.sourceURL)) {
    return null;
  }

  const { scope, label: appearanceLabel } = classifyAppearanceScope(item);
  const { category, label: categoryLabel } = mapCategory(item);
  const schedule = extractScheduleDatesFromItem(item);
  const videoId =
    item.videoId || extractYouTubeVideoId(item.youtubeURL || item.sourceURL) || undefined;

  return {
    id: item.id,
    title: item.title,
    summary: item.description,
    publishedAt: /^\d{4}-\d{2}-\d{2}/.test(item.publishedDate || "")
      ? item.publishedDate
      : null,
    eventStartAt: schedule.eventStartAt,
    eventEndAt: schedule.eventEndAt,
    hasExplicitStartTime: schedule.hasExplicitStartTime,
    displayUntilAt: schedule.displayUntilAt,
    deadlineAt: schedule.deadlineAt,
    verifiedAt: item.lastCheckedAt || item.publishedDate || "",
    sourceUrl: item.sourceURL,
    venueOrMedia: item.sourceName || item.channelName || "公式情報",
    appearanceScope: scope,
    appearanceLabel,
    verificationStatus: item.verified ? "verified" : "pending",
    category,
    categoryLabel,
    thumbnailUrl: item.thumbnailURL || "/images/logo.png",
    videoId,
    raw: item,
  };
}

/**
 * 受付期限（deadlineAt）の現在ステータスを判定
 * 締切超過を「受付中」と表示することを構造的に防止する
 */
export function getDeadlineStatus(
  deadlineAt: string | null,
  now: Date
): DeadlineStatus {
  if (!deadlineAt) return "none";
  const deadlineMs = Date.parse(deadlineAt);
  if (Number.isNaN(deadlineMs)) return "none";
  return now.getTime() <= deadlineMs ? "open" : "closed";
}

/**
 * URL・タイトルによる重複排除（公式ニュース・予定の重複統合）
 */
function dedupeBySourceAndTitle(items: TodayNormalizedItem[]): TodayNormalizedItem[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const result: TodayNormalizedItem[] = [];

  for (const item of items) {
    const normUrl = item.sourceUrl.replace(/\/$/, "").toLowerCase();
    const normTitle = item.title
      .replace(/【[^】]+】/g, "")
      .replace(/\s+/g, "")
      .toLowerCase();
    if (seenUrls.has(normUrl) || (normTitle.length >= 10 && seenTitles.has(normTitle))) {
      continue;
    }
    seenUrls.add(normUrl);
    seenTitles.add(normTitle);
    result.push(item);
  }
  return result;
}

/**
 * 決定論的ハッシュ（同じ日・同じタイムゾーンなら全ユーザーに同一のおすすめを返す）
 */
function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * しょこらTODAY 全6セクションのデータ構築（純粋関数・テスタブル）
 */
export function buildTodayDashboardData(
  rawItems: LinkItem[],
  now: Date = new Date()
): TodayDashboardData {
  const jst = getJstDateParts(now);
  const nowMs = now.getTime();
  const todayStartMs = Date.parse(`${jst.dateKey}T00:00:00+09:00`);
  const todayEndMs = Date.parse(`${jst.dateKey}T23:59:59+09:00`);

  const normalizedAll = rawItems
    .map(normalizeLinkItem)
    .filter((x): x is TodayNormalizedItem => x !== null && x.verificationStatus === "verified");

  // --- SECTION 01: TODAY（今日の笙古ちゃん） ---
  // 条件: eventStartAt が確認済み かつ 本日（JST）に開始または進行中 かつ まだ終了していない
  const todayCandidates = normalizedAll.filter((item) => {
    if (!item.eventStartAt) return false;
    const startMs = Date.parse(item.eventStartAt);
    const effectiveEndStr = item.eventEndAt || item.displayUntilAt;
    const endMs = effectiveEndStr ? Date.parse(effectiveEndStr) : startMs;
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;

    const startsToday = startMs >= todayStartMs && startMs <= todayEndMs;
    const spansToday = startMs <= todayEndMs && endMs >= todayStartMs;
    const notEndedYet = endMs >= nowMs;
    return (startsToday || spansToday) && notEndedYet;
  });

  const todayEvents = dedupeBySourceAndTitle(
    todayCandidates.sort((a, b) => Date.parse(a.eventStartAt!) - Date.parse(b.eventStartAt!))
  );
  const todayEventIds = new Set(todayEvents.map((e) => e.id));

  // --- SECTION 02: UP NEXT（これからの出演・イベント 最大5件） ---
  // 条件: eventStartAt が確認済み かつ 終了していない かつ 明日以降の未来（TODAY重複除外）
  const upNextCandidates = normalizedAll.filter((item) => {
    if (!item.eventStartAt) return false;
    if (todayEventIds.has(item.id)) return false;
    const startMs = Date.parse(item.eventStartAt);
    const effectiveEndStr = item.eventEndAt || item.displayUntilAt;
    const endMs = effectiveEndStr ? Date.parse(effectiveEndStr) : startMs;
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;

    // すでに終了したイベントは確実に除外
    if (endMs < nowMs) return false;
    // 未来の開催開始日時のみ（今日以降）
    return startMs > todayEndMs;
  });

  const upNextEvents = dedupeBySourceAndTitle(
    upNextCandidates.sort((a, b) => Date.parse(a.eventStartAt!) - Date.parse(b.eventStartAt!))
  ).slice(0, 5);

  // --- SECTION 03: LATEST NEWS（最新公式ニュース 最大5件） ---
  const newsCandidates = normalizedAll.filter((item) => {
    const cat = item.raw.category;
    const ct = item.raw.contentType;
    return (
      cat === "ニュース" ||
      cat === "公式情報" ||
      cat === "テレビ・ラジオ" ||
      cat === "イベント" ||
      cat === "メディア" ||
      ct === "news" ||
      ct === "official" ||
      ct === "tv" ||
      ct === "radio" ||
      ct === "magazine"
    );
  });

  const latestNews = dedupeBySourceAndTitle(
    [...newsCandidates].sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""))
  ).slice(0, 5);

  // --- SECTION 04: ON THIS DAY（今日は何の日？ しょこらの記録） ---
  // 過去の同じ月日（MM-DD、今年より前の年）を抽出
  const pastRecords = normalizedAll.filter((item) => {
    if (!item.publishedAt || !/^\d{4}-\d{2}-\d{2}$/.test(item.publishedAt)) return false;
    const itemYear = parseInt(item.publishedAt.slice(0, 4), 10);
    return itemYear < jst.year;
  });

  const exactMatches = dedupeBySourceAndTitle(
    pastRecords
      .filter((item) => item.publishedAt!.slice(5, 10) === jst.monthDayKey)
      .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""))
  ).slice(0, 4);

  let onThisDay: OnThisDayResult;
  const targetMonthDayLabel = `${jst.month}月${jst.day}日`;

  if (exactMatches.length > 0) {
    onThisDay = {
      mode: "exact",
      sectionLabel: `${targetMonthDayLabel}の活動記録`,
      targetMonthDayLabel,
      items: exactMatches,
    };
  } else {
    // 代替表示：同月の直近日付の活動記録を「この時期の活動記録」として明確に区別
    const sameMonthRecords = pastRecords
      .filter((item) => parseInt(item.publishedAt!.slice(5, 7), 10) === jst.month)
      .sort((a, b) => {
        const dayA = parseInt(a.publishedAt!.slice(8, 10), 10);
        const dayB = parseInt(b.publishedAt!.slice(8, 10), 10);
        const diffA = Math.abs(dayA - jst.day);
        const diffB = Math.abs(dayB - jst.day);
        if (diffA !== diffB) return diffA - diffB;
        return (b.publishedAt || "").localeCompare(a.publishedAt || "");
      });

    const nearbyMatches = dedupeBySourceAndTitle(sameMonthRecords).slice(0, 3);
    if (nearbyMatches.length > 0) {
      onThisDay = {
        mode: "nearby",
        sectionLabel: `この時期（${jst.month}月）の活動記録`,
        targetMonthDayLabel,
        items: nearbyMatches,
      };
    } else {
      onThisDay = {
        mode: "empty",
        sectionLabel: `${targetMonthDayLabel}の活動記録`,
        targetMonthDayLabel,
        items: [],
      };
    }
  }

  // --- SECTION 05: DISCOVER SHOKORA（今日のおすすめ 1〜3件・決定論的ローテーション） ---
  const discoverPool = dedupeBySourceAndTitle(
    normalizedAll.filter((item) => {
      if (item.raw.videoStatus === "unavailable") return false;
      const isYoutube = Boolean(item.videoId) || item.category === "youtube";
      const isInterviewOrFeature =
        item.raw.category === "インタビュー" ||
        item.raw.category === "料理" ||
        item.raw.category === "マラソン・スポーツ" ||
        item.raw.category === "ベイスターズ" ||
        item.raw.isHighlight === true ||
        item.raw.isFeatured === true;
      return isYoutube || isInterviewOrFeature;
    })
  );

  // 日付（jstDateKey）+ コンテンツID で決定論的スコアを算出して毎日ローテーション
  // 動画と記事・インタビューがバランスよく並ぶように選定（同日・同JSTなら全ユーザー同一）
  const sortByDailyHash = (list: TodayNormalizedItem[]) =>
    [...list].sort((a, b) => {
      const ha = deterministicHash(`${jst.dateKey}::${a.id}`);
      const hb = deterministicHash(`${jst.dateKey}::${b.id}`);
      return ha - hb;
    });

  const videoPool = sortByDailyHash(
    discoverPool.filter((i) => Boolean(i.videoId) || i.category === "youtube")
  );
  const articlePool = sortByDailyHash(
    discoverPool.filter((i) => !i.videoId && i.category !== "youtube")
  );

  const selectedDiscover: TodayNormalizedItem[] = [];
  const usedIds = new Set<string>();
  const pushUnique = (item?: TodayNormalizedItem) => {
    if (!item || usedIds.has(item.id)) return;
    usedIds.add(item.id);
    selectedDiscover.push(item);
  };

  // 最大3件: YouTube 1〜2件 + 記事/インタビュー/記録 1〜2件
  pushUnique(videoPool[0]);
  pushUnique(articlePool[0]);
  pushUnique(videoPool[1] || articlePool[1]);
  if (selectedDiscover.length < 3) {
    for (const item of sortByDailyHash(discoverPool)) {
      pushUnique(item);
      if (selectedDiscover.length >= 3) break;
    }
  }
  const discoverItems = selectedDiscover.slice(0, 3);

  return {
    jstDateKey: jst.dateKey,
    jstDateLabel: jst.dateLabel,
    nowIsoJst: jst.isoJst,
    todayEvents,
    upNextEvents,
    latestNews,
    onThisDay,
    discoverItems,
  };
}

/**
 * 日時表示フォーマット（確認済みの情報のみ表示し、未確認時刻は補完しない）
 */
export function formatEventDateTimeLabel(item: TodayNormalizedItem): string {
  if (!item.eventStartAt) return "日時未確認";
  const datePart = item.eventStartAt.slice(0, 10);
  const [y, m, d] = datePart.split("-").map((v) => parseInt(v, 10));
  const wd = WEEKDAYS_JA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const base = `${y}.${pad2(m)}.${pad2(d)}（${wd}）`;

  if (!item.hasExplicitStartTime) {
    return base;
  }

  const startTime = item.eventStartAt.slice(11, 16);
  if (item.eventEndAt) {
    const endTime = item.eventEndAt.slice(11, 16);
    return `${base} ${startTime}〜${endTime}`;
  }
  return `${base} ${startTime}〜`;
}
