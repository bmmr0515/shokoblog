import { track } from "@vercel/analytics";

type TodayEventPayload = Record<string, string | number | boolean>;

/**
 * しょこらTODAY 匿名イベント計測ラッパー（Vercel Analytics）
 * - 個人情報は一切送信しない
 * - Hobby プラン等でカスタムイベントが集計対象外でもエラーを出さず安全に動作
 */
function safeTrack(eventName: string, payload: TodayEventPayload): void {
  if (typeof window === "undefined") return;
  try {
    track(eventName, payload);
  } catch {
    // 計測失敗でUIを阻害しない
  }
}

export function trackTodayPageView(jstDateKey: string): void {
  safeTrack("today_page_view", { date: jstDateKey });
}

export function trackHomeToTodayClick(source: string): void {
  safeTrack("home_to_today_click", { source });
}

export function trackTodayScheduleClick(itemId: string, section: "today" | "up_next" | "home_now"): void {
  safeTrack("today_schedule_click", { itemId, section });
}

export function trackTodayNewsClick(itemId: string, source: "today_latest" | "home_now"): void {
  safeTrack("today_official_news_click", { itemId, source });
}

export function trackTodayRelatedClick(targetHref: string, section: "discover" | "more" | "on_this_day"): void {
  safeTrack("today_related_content_click", { target: targetHref, section });
}
