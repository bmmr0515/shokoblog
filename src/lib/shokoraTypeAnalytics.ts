import { track } from "@vercel/analytics";
import { SHOKORA_TYPE_VERSION } from "@/data/shokoraTypeData";
import type { ShokoraTypeCode } from "@/types/shokoraType";

type DiagnosisEventPayload = Record<string, string | number | boolean>;

/**
 * Vercel Analytics 匿名イベント送信ラッパー
 *
 * - 個人を特定できる情報や個別の回答履歴は一切送信しません。
 * - Vercel Analytics のカスタムイベントは Pro 以上のプランでダッシュボード集計されます。
 *   Hobby プラン等でカスタムイベントが集計対象外であってもエラーを起こさず安全に動作します。
 */
function safeTrack(eventName: string, payload: DiagnosisEventPayload): void {
  if (typeof window === "undefined") return;
  try {
    track(eventName, payload);
  } catch {
    // 計測失敗で診断UXを阻害しない
  }
}

export function trackDiagnosisStart(): void {
  safeTrack("shokora_type_start", {
    version: SHOKORA_TYPE_VERSION,
  });
}

export function trackDiagnosisComplete(typeCode: ShokoraTypeCode): void {
  safeTrack("shokora_type_complete", {
    version: SHOKORA_TYPE_VERSION,
    type: typeCode,
  });
}

export function trackDiagnosisShareX(
  typeCode: ShokoraTypeCode,
  method: "intent" | "web_share"
): void {
  safeTrack("shokora_type_share_x", {
    version: SHOKORA_TYPE_VERSION,
    type: typeCode,
    method,
  });
}

export function trackDiagnosisSaveImage(
  typeCode: ShokoraTypeCode,
  method: "download" | "share_sheet"
): void {
  safeTrack("shokora_type_save_image", {
    version: SHOKORA_TYPE_VERSION,
    type: typeCode,
    method,
  });
}

export function trackDiagnosisRecommendClick(
  typeCode: ShokoraTypeCode,
  targetHref: string
): void {
  safeTrack("shokora_type_click_recommend", {
    version: SHOKORA_TYPE_VERSION,
    type: typeCode,
    target: targetHref,
  });
}
