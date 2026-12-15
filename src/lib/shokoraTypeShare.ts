import { SHOKORA_TYPE_VERSION, SHOKORA_TYPES } from "@/data/shokoraTypeData";
import { PRODUCTION_SITE_URL } from "@/lib/site";
import { calculateTwitterWeight } from "@/lib/quizShare";
import type { ShokoraTypeCode } from "@/types/shokoraType";

export const SHOKORA_TYPE_ROUTE = "/shokora-type";

/**
 * 共有用URL（タイプIDと診断バージョンのみを含め、個人の回答内容は一切含めない）
 */
export function buildShokoraTypeShareUrl(
  typeCode: ShokoraTypeCode,
  version: string = SHOKORA_TYPE_VERSION
): string {
  const params = new URLSearchParams({
    type: typeCode,
    v: version,
  });
  return `${PRODUCTION_SITE_URL}${SHOKORA_TYPE_ROUTE}?${params.toString()}`;
}

/**
 * X共有用テキストを生成（280重み制限を厳格に検証）
 */
export function buildShokoraTypeShareText(
  typeCode: ShokoraTypeCode,
  version: string = SHOKORA_TYPE_VERSION
): {
  shareText: string;
  shareUrl: string;
  weight: number;
  withinLimit: boolean;
} {
  const profile = SHOKORA_TYPES[typeCode];
  const shareUrl = buildShokoraTypeShareUrl(typeCode, version);

  const shareText = `「しょこらタイプ診断」の結果は\n【${profile.name}】でした！\n\n${profile.shareHook}\nあなたはどんなしょこらタイプ？\n\n#瀧脇笙古 #しょこらタイプ診断\n${shareUrl}`;

  const weight = calculateTwitterWeight(shareText);
  if (weight <= 280) {
    return {
      shareText,
      shareUrl,
      weight,
      withinLimit: true,
    };
  }

  // 万一280重みを超える場合はshareHookを省略した短縮フォーマットにフォールバック
  const compactText = `「しょこらタイプ診断」の結果は\n【${profile.name}】でした！\n\nあなたはどんなしょこらタイプ？\n\n#瀧脇笙古 #しょこらタイプ診断\n${shareUrl}`;
  const compactWeight = calculateTwitterWeight(compactText);

  return {
    shareText: compactText,
    shareUrl,
    weight: compactWeight,
    withinLimit: compactWeight <= 280,
  };
}

/**
 * X Web Intent URL を生成
 */
export function buildShokoraTypeXIntentUrl(shareText: string): string {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
}
