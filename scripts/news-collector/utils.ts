import crypto from "crypto";

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * Date を日本時間 (JST, +09:00) の YYYY-MM-DD に変換する
 */
export function formatJstDate(date: Date = new Date()): string {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(jst.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Date を日本時間 (JST, +09:00) の ISO-8601 文字列に変換する
 */
export function formatJstIso(date: Date = new Date()): string {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(jst.getUTCDate()).padStart(2, "0");
  const hh = String(jst.getUTCHours()).padStart(2, "0");
  const mm = String(jst.getUTCMinutes()).padStart(2, "0");
  const ss = String(jst.getUTCSeconds()).padStart(2, "0");
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}+09:00`;
}

/**
 * 様々な日付文字列を YYYY-MM-DD に正規化する
 */
export function parseJapaneseOrIsoDate(
  input: string | null | undefined,
  fallbackYear?: number
): string | null {
  if (!input) return null;
  const cleaned = input.trim();

  // YYYY-MM-DD / YYYY.MM.DD / YYYY/MM/DD
  const ymd = cleaned.match(/(\d{4})[./年-](\d{1,2})[./月-](\d{1,2})/);
  if (ymd) {
    const y = ymd[1];
    const m = ymd[2].padStart(2, "0");
    const d = ymd[3].padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // RFC2822 / ISO date string (RSS pubDate 等)
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime()) && /\d{4}/.test(cleaned)) {
    return formatJstDate(parsed);
  }

  // M月D日 (年省略時は fallbackYear を使用)
  if (fallbackYear) {
    const md = cleaned.match(/(\d{1,2})月(\d{1,2})日/);
    if (md) {
      const m = md[1].padStart(2, "0");
      const d = md[2].padStart(2, "0");
      return `${fallbackYear}-${m}-${d}`;
    }
  }

  return null;
}

/**
 * 指定された発表日 (YYYY-MM-DD) が基準日から過去 lookbackDays 日以内かを判定する
 * （過去記事の誤登録防止 + GitHub Actions 遅延耐性の両立）
 */
export function isWithinLookbackWindow(
  publishedAt: string,
  referenceDate: Date,
  lookbackDays: number
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)) return false;
  const pubMs = new Date(`${publishedAt}T00:00:00+09:00`).getTime();
  if (Number.isNaN(pubMs)) return false;

  const refDateStr = formatJstDate(referenceDate);
  const refEndMs = new Date(`${refDateStr}T23:59:59+09:00`).getTime();
  const minMs = refEndMs - (lookbackDays + 1) * 24 * 60 * 60 * 1000;
  // 未来日すぎるノイズは除外（最大+2日まで許容）
  const maxMs = refEndMs + 2 * 24 * 60 * 60 * 1000;
  return pubMs >= minMs && pubMs <= maxMs;
}

/**
 * URLを正規化する（プロトコル統一・トラッキングクエリ除去・末尾スラッシュ統一）
 */
export function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed);
    u.protocol = "https:";
    u.hostname = u.hostname.toLowerCase();
    if (u.hostname.startsWith("www.")) {
      // YouTube以外は www. の揺れを吸収
      if (!u.hostname.includes("youtube.com")) {
        u.hostname = u.hostname.slice(4);
      }
    }
    u.hash = "";

    // トラッキング系クエリパラメータを除去
    const dropParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "fbclid",
      "gclid",
      "oc",
      "ref",
      "s",
      "t",
    ];
    for (const p of dropParams) {
      u.searchParams.delete(p);
    }

    // パスの末尾スラッシュを除去（ルート以外）
    if (u.pathname.length > 1 && u.pathname.endsWith("/")) {
      u.pathname = u.pathname.slice(0, -1);
    }

    return u.toString();
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, "");
  }
}

/**
 * URLから出典固有の記事IDを抽出する（重複判定の主キー）
 */
export function extractSourceArticleId(rawUrl: string): string | null {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) return null;

  // ＝LOVE公式 NEWS
  const eqNews = normalized.match(/equal-love\.jp\/news\/detail\/(\d+)/i);
  if (eqNews) return `equal-love-news:${eqNews[1]}`;

  // ＝LOVE公式 SCHEDULE
  const eqSched = normalized.match(/equal-love\.jp\/schedule\/detail\/(\d+)/i);
  if (eqSched) return `equal-love-schedule:${eqSched[1]}`;

  // ライブドアニュース
  const livedoor = normalized.match(/news\.livedoor\.com\/article\/detail\/(\d+)/i);
  if (livedoor) return `livedoor:${livedoor[1]}`;

  // Smart FLASH
  const smartFlash = normalized.match(/smart-flash\.jp\/.+\/(\d+)/i);
  if (smartFlash) return `smart-flash:${smartFlash[1]}`;

  // PR TIMES
  const prtimes = normalized.match(/prtimes\.jp\/main\/html\/rd\/p\/([0-9.]+)/i);
  if (prtimes) return `prtimes:${prtimes[1]}`;

  // YouTube
  const ytWatch = normalized.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (ytWatch) return `youtube:${ytWatch[1]}`;
  const ytShort = normalized.match(/(?:youtu\.be|youtube\.com\/shorts)\/([a-zA-Z0-9_-]{11})/);
  if (ytShort) return `youtube:${ytShort[1]}`;

  return null;
}

/**
 * 安定した決定論的 articleId を生成する
 */
export function buildArticleId(
  sourceArticleId: string | null,
  normalizedUrl: string,
  publishedAt: string
): string {
  if (sourceArticleId) {
    const safe = sourceArticleId.replace(/[^a-zA-Z0-9_-]/g, "-");
    return `auto-${safe}`;
  }
  const hash = crypto
    .createHash("sha256")
    .update(normalizedUrl)
    .digest("hex")
    .slice(0, 12);
  return `auto-${publishedAt.replace(/-/g, "")}-${hash}`;
}

/**
 * 外部テキストの安全な正規化（データとしてのみ扱い、制御文字・過剰空白を除去）
 */
export function sanitizeExternalText(raw: string, maxLength = 400): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength - 1)}…`;
}

/**
 * タイトル比較用に表記揺れを吸収して正規化する
 */
export function normalizeTitleForMatch(title: string): string {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/【(?:出演情報|掲載情報|お知らせ|グッズ|ライブ\/イベント|リリース|写真)】/g, " ")
    .replace(/※[^\s]+/g, " ")
    .replace(/[「」『』""''()（）【】\[\]！？!?・〜～―ー\-:：,、。.\s]/g, "")
    .replace(/=love|イコラブ/g, "equallove")
    .trim();
}

/**
 * 文字バイグラム（2-gram）による Jaccard 類似度を計算する (0.0 〜 1.0)
 */
export function calculateTitleSimilarity(titleA: string, titleB: string): number {
  const a = normalizeTitleForMatch(titleA);
  const b = normalizeTitleForMatch(titleB);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const toBigrams = (s: string): Set<string> => {
    const set = new Set<string>();
    if (s.length < 2) {
      set.add(s);
      return set;
    }
    for (let i = 0; i < s.length - 1; i++) {
      set.add(s.slice(i, i + 2));
    }
    return set;
  };

  const setA = toBigrams(a);
  const setB = toBigrams(b);
  let intersection = 0;
  for (const bg of setA) {
    if (setB.has(bg)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * 番組名・イベント名など特徴的な固有名詞キーを抽出する
 */
export function extractEventSignatureTokens(text: string): string[] {
  const normalized = text.normalize("NFKC").toLowerCase();
  const tokens: string[] = [];

  // 「〜」「『〜』」内の固有名詞を抽出
  const quoted = normalized.matchAll(/[「『]([^」』]{3,35})[」』]/g);
  for (const m of quoted) {
    const val = m[1].replace(/\s+/g, "");
    if (
      val.length >= 3 &&
      val !== "=love" &&
      val !== "イコラブ" &&
      val !== "全ては=love"
    ) {
      tokens.push(val);
    }
  }

  // 主要イベント・番組キーワード
  const knownEvents = [
    "ミラクル9",
    "今年イチバン聴いた歌",
    "年間ミュージックアワード",
    "バブーシュカ",
    "アド街ック天国",
    "venue101",
    "fns歌謡祭",
    "ベストアーティスト",
    "cdtv",
    "紅白歌合戦",
    "東京ドーム",
    "バンテリンドーム",
    "名古屋ドーム",
    "bay☆スタ",
    "プロ野球ニュース",
    "sasuke",
    "東京マラソン",
    "横浜マラソン",
    "相川七瀬",
    "bigbang対談",
    "beyondkyun",
    "美的",
    "flash",
    "superlive",
    "ミュージックステーション",
    "mステ",
  ];
  for (const kw of knownEvents) {
    if (normalized.includes(kw)) {
      tokens.push(kw);
    }
  }

  return Array.from(new Set(tokens));
}
