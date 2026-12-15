"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  SHOKORA_AXES,
  SHOKORA_TYPE_ORDER,
  SHOKORA_TYPE_VERSION,
  SHOKORA_TYPES,
} from "@/data/shokoraTypeData";
import {
  buildShokoraTypeShareText,
  buildShokoraTypeXIntentUrl,
} from "@/lib/shokoraTypeShare";
import {
  trackDiagnosisRecommendClick,
  trackDiagnosisShareX,
} from "@/lib/shokoraTypeAnalytics";
import type { DiagnosisEvaluation } from "@/types/shokoraType";
import { ShokoraTypeIcon } from "./ShokoraTypeIcon";
import { ShokoraTypeResultCanvas } from "./ShokoraTypeResultCanvas";
import { AdSenseAd } from "@/components/ads/AdSenseAd";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Heart,
  Lightbulb,
  RotateCcw,
  Share2,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface ShokoraTypeResultProps {
  evaluation: DiagnosisEvaluation;
  isSharedPreview?: boolean;
  onRetry: () => void;
}

export const ShokoraTypeResult: React.FC<ShokoraTypeResultProps> = ({
  evaluation,
  isSharedPreview = false,
  onRetry,
}) => {
  const [showAllTypes, setShowAllTypes] = useState(false);
  const [canUseWebShare, setCanUseWebShare] = useState(false);
  const { profile, axes } = evaluation;

  useEffect(() => {
    setCanUseWebShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
  }, []);

  const { shareText, shareUrl } = buildShokoraTypeShareText(
    profile.code,
    evaluation.version
  );
  const xIntentUrl = buildShokoraTypeXIntentUrl(shareText);

  const axisRows = [
    { meta: SHOKORA_AXES.A, result: axes.A },
    { meta: SHOKORA_AXES.B, result: axes.B },
    { meta: SHOKORA_AXES.C, result: axes.C },
  ];

  const handleNativeWebShare = async () => {
    if (typeof navigator === "undefined" || !navigator.share) return;
    try {
      trackDiagnosisShareX(profile.code, "web_share");
      await navigator.share({
        title: `しょこらタイプ診断｜${profile.name}`,
        text: `「しょこらタイプ診断」の結果は【${profile.name}】でした！あなたはどんなしょこらタイプ？ #瀧脇笙古 #しょこらタイプ診断`,
        url: shareUrl,
      });
    } catch {
      // キャンセル時は何もしない
    }
  };

  return (
    <div className="max-w-[820px] mx-auto space-y-8 pb-8">
      {/* 共有URLから開いた際の案内バナー */}
      {isSharedPreview && (
        <div className="bg-[#FFF9ED] border-2 border-[#F6C744] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs sm:text-sm font-sans">
            <div className="font-bold text-[#191919]">
              共有された診断タイプ（{profile.code}）を表示しています
            </div>
            <p className="text-xs text-[#5C4533]">
              12の質問に答えると、あなた自身の3軸バランスと推し活タイプを分析できます。
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="px-5 py-2.5 bg-[#191919] hover:bg-[#5C4533] text-[#F6C744] hover:text-white font-maru font-extrabold text-xs sm:text-sm rounded-xl shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>自分も診断してみる</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================================================================ */}
      {/* 1. メイン結果カード（スマホでスクショしたくなる主役カード） */}
      {/* ================================================================ */}
      <section
        aria-label="診断結果サマリー"
        className="relative overflow-hidden rounded-3xl border-2 p-6 sm:p-10 shadow-md space-y-7"
        style={{
          borderColor: profile.palette.border,
          background: `linear-gradient(160deg, #FFFDF7 0%, ${profile.palette.tintBg} 55%, ${profile.palette.canvasAccentBg} 100%)`,
        }}
      >
        {/* 上部バッジ行 */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono font-bold">
          <span className="text-[#8C694D] tracking-wider uppercase">
            SHOKORA TYPE // Ver.{SHOKORA_TYPE_VERSION}
          </span>
          <span
            className="px-3 py-1 rounded-full bg-white border font-extrabold"
            style={{
              color: profile.palette.accent,
              borderColor: profile.palette.border,
            }}
          >
            TYPE {profile.number} / 08 · {profile.code}
          </span>
        </div>

        {/* アイコン ＆ タイプ名主役ブロック */}
        <div className="text-center space-y-4 py-1">
          <div className="flex justify-center">
            <ShokoraTypeIcon
              kind={profile.iconKind}
              accentColor={profile.palette.accent}
              softColor={profile.palette.accentSoft}
              size={88}
              className="drop-shadow-xs"
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-mono font-bold text-[#8C694D] tracking-widest uppercase">
              {profile.englishSubtitle}
            </div>
            <h2 className="text-2xl sm:text-4xl font-maru font-black text-[#191919] tracking-tight leading-snug">
              {profile.name}
            </h2>
            <div
              className="w-20 h-1.5 rounded-full mx-auto"
              style={{ backgroundColor: profile.palette.accentSoft }}
            />
          </div>

          <p className="text-sm sm:text-base font-maru font-bold text-[#5C4533] max-w-[540px] mx-auto leading-relaxed">
            {profile.catchphrase}
          </p>
        </div>

        {/* 3軸の傾向グラフ */}
        <div className="bg-white/95 border border-[#F0E4CE] rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F0E4CE] pb-2.5">
            <span className="text-[11px] font-mono font-bold text-[#8C694D] uppercase tracking-wider">
              3軸の推し活バランス
            </span>
            {isSharedPreview && (
              <span className="text-[10px] font-sans font-bold text-[#8C694D]">
                ※代表バランス表示
              </span>
            )}
          </div>

          <div className="space-y-4">
            {axisRows.map(({ meta, result }) => {
              const isNegWinner = result.winner === meta.negativePole.code;
              const markerLeft = Math.max(
                4,
                Math.min(96, ((result.score + 8) / 16) * 100)
              );
              const fillLeft = Math.min(50, markerLeft);
              const fillWidth = Math.max(2, Math.abs(markerLeft - 50));

              return (
                <div key={meta.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-sans">
                    <span
                      className={
                        isNegWinner
                          ? "font-extrabold text-[#191919]"
                          : "font-semibold text-[#8C694D]"
                      }
                    >
                      {meta.negativePole.label}
                      <span className="font-mono text-[10px] ml-1">
                        ({meta.negativePole.code} {result.negativePercent}%)
                      </span>
                    </span>
                    <span className="hidden sm:inline text-[10px] font-mono text-[#8C694D]">
                      {meta.japaneseLabel}
                    </span>
                    <span
                      className={
                        !isNegWinner
                          ? "font-extrabold text-[#191919]"
                          : "font-semibold text-[#8C694D]"
                      }
                    >
                      {meta.positivePole.label}
                      <span className="font-mono text-[10px] ml-1">
                        ({meta.positivePole.code} {result.positivePercent}%)
                      </span>
                    </span>
                  </div>

                  {/* トラック＆スコアバー */}
                  <div
                    className="relative h-3 bg-[#F3E8D2] rounded-full"
                    aria-label={`${meta.japaneseLabel}: ${meta.negativePole.label}${result.negativePercent}%、${meta.positivePole.label}${result.positivePercent}%`}
                  >
                    {/* 中央基準線 */}
                    <div className="absolute left-1/2 top-[-2px] bottom-[-2px] w-0.5 bg-[#CBB79A] -translate-x-1/2" />
                    {/* 中央からの伸び */}
                    <div
                      className="absolute top-0 bottom-0 rounded-full"
                      style={{
                        left: `${fillLeft}%`,
                        width: `${fillWidth}%`,
                        backgroundColor: profile.palette.accentSoft,
                      }}
                    />
                    {/* 現在位置ドット */}
                    <div
                      className="absolute top-1/2 w-4 h-4 rounded-full border-2 border-white shadow-xs -translate-x-1/2 -translate-y-1/2"
                      style={{
                        left: `${markerLeft}%`,
                        backgroundColor: profile.palette.accent,
                      }}
                    />
                  </div>

                  {!isSharedPreview && result.tieBroken && (
                    <p className="text-[10px] text-[#8C694D] font-sans text-right">
                      ※両方の魅力をバランスよく併せ持つため、直近の強い選択傾向から「
                      {isNegWinner
                        ? meta.negativePole.label
                        : meta.positivePole.label}
                      」寄りと判定しました
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* カード下部ブランド印字 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] font-mono text-[#8C694D]">
          <span>しょこらの部屋 // SHOKORA TYPE</span>
          <span>※非公式ファン企画（推し活スタイル診断）</span>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 2. X共有 ＆ もう一度診断する（画像保存とは明確に分離） */}
      {/* ================================================================ */}
      <section className="bg-white border border-[#F0E4CE] rounded-2xl p-5 sm:p-6 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={xIntentUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackDiagnosisShareX(profile.code, "intent")}
            className="w-full sm:w-auto px-7 py-3.5 bg-[#191919] hover:bg-[#333333] text-white font-maru font-extrabold text-sm rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[#F6C744]" />
            <span>Xで結果を共有する</span>
          </a>

          {canUseWebShare && (
            <button
              type="button"
              onClick={handleNativeWebShare}
              className="w-full sm:w-auto px-5 py-3.5 bg-[#FFF9ED] hover:bg-[#FFF4C7] text-[#5C4533] border border-[#F0E4CE] font-maru font-bold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#E99A32]" />
              <span>他のアプリで共有</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRetry}
            className="w-full sm:w-auto px-6 py-3.5 bg-[#F6C744] hover:bg-[#E99A32] text-[#191919] hover:text-white font-maru font-extrabold text-sm rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>もう一度診断する</span>
          </button>
        </div>
        <p className="text-[11px] text-[#8C694D] text-center font-sans">
          ※共有リンクにはタイプIDと診断バージョンのみが含まれ、個人の回答内容は含まれません。結果画像を添付したい場合は下の「結果画像を保存」から保存してご利用ください。
        </p>
      </section>

      {/* ================================================================ */}
      {/* 3. タイプ詳細解説（総合解説・大切にすること・得意な楽しみ方・コツ） */}
      {/* ================================================================ */}
      <section className="bg-white border border-[#F0E4CE] rounded-3xl p-6 sm:p-8 shadow-2xs space-y-6">
        <div className="border-b border-[#F0E4CE] pb-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#E99A32] uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>YOUR OSHI-KATSU STYLE PROFILE</span>
          </div>
          <h3 className="font-maru font-extrabold text-lg sm:text-xl text-[#191919]">
            「{profile.name}」の推し活スタイル
          </h3>
        </div>

        {/* 総合解説 */}
        <p className="text-sm sm:text-[15px] text-[#5C4533] font-sans font-medium leading-loose">
          {profile.summary}
        </p>

        {/* 推し活で大切にすること */}
        <div className="p-4 sm:p-5 bg-[#FFF9ED] border border-[#F0E4CE] rounded-2xl space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-maru font-extrabold text-[#191919]">
            <Heart className="w-4 h-4 text-[#E99A32]" />
            <span>推し活で大切にすること</span>
          </div>
          <p className="text-xs sm:text-sm text-[#5C4533] font-sans font-bold leading-relaxed">
            {profile.coreValue}
          </p>
        </div>

        {/* 得意な楽しみ方 3項目 */}
        <div className="space-y-3">
          <h4 className="font-maru font-extrabold text-sm sm:text-base text-[#191919] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#E99A32]" />
            <span>得意な楽しみ方</span>
          </h4>
          <ul className="space-y-2.5">
            {profile.strengths.map((item, idx) => (
              <li
                key={item}
                className="flex items-start gap-3 p-3.5 bg-[#FFFDF7] border border-[#F0E4CE] rounded-xl text-xs sm:text-sm text-[#5C4533] font-sans font-medium leading-relaxed"
              >
                <span className="w-6 h-6 rounded-full bg-[#FFF4C7] text-[#5C4533] font-mono font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 自分らしい応援のコツ */}
        <div className="p-4 sm:p-5 bg-[#FFFDF7] border-l-4 border-[#F6C744] rounded-r-2xl space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-maru font-extrabold text-[#191919]">
            <Lightbulb className="w-4 h-4 text-[#E99A32]" />
            <span>自分らしい応援のコツ</span>
          </div>
          <p className="text-xs sm:text-sm text-[#5C4533] font-sans leading-relaxed">
            {profile.supportTip}
          </p>
        </div>

        <p className="text-[11px] text-[#8C694D] font-sans leading-relaxed pt-1 border-t border-[#F0E4CE]">
          ※本診断は推し活の楽しみ方の傾向をエンターテインメントとして表現したものです。心理学的・医学的な診断ではなく、診断結果の分布は参加者の任意回答による偏りを含みます。
        </p>
      </section>

      {/* ================================================================ */}
      {/* 4. 結果画像生成（1080×1350px） */}
      {/* ================================================================ */}
      <ShokoraTypeResultCanvas evaluation={evaluation} />

      {/* ================================================================ */}
      {/* 5. このタイプにおすすめの「しょこらの部屋」コンテンツ（2件） */}
      {/* ================================================================ */}
      <section className="bg-[#FFF9ED] border border-[#F0E4CE] rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#E99A32] uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>RECOMMENDED FOR YOUR TYPE</span>
          </div>
          <h3 className="font-maru font-extrabold text-base sm:text-lg text-[#191919]">
            「{profile.name}」におすすめのコンテンツ
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {profile.recommendedContents.map((rec) => (
            <Link
              key={rec.href + rec.title}
              href={rec.href}
              onClick={() => trackDiagnosisRecommendClick(profile.code, rec.href)}
              className="group p-5 bg-white hover:bg-[#FFFDF7] border border-[#F0E4CE] hover:border-[#F6C744] rounded-2xl transition-colors shadow-2xs flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-0.5 bg-[#FFF4C7] text-[#5C4533] font-mono font-bold text-[10px] rounded-full border border-[#F6C744]/40">
                  {rec.badge}
                </span>
                <div className="font-maru font-extrabold text-sm sm:text-base text-[#191919] group-hover:text-[#E99A32] transition-colors flex items-center justify-between gap-2">
                  <span>{rec.title}</span>
                  <ArrowRight className="w-4 h-4 text-[#8C694D] group-hover:text-[#E99A32] shrink-0" />
                </div>
              </div>
              <p className="text-xs text-[#5C4533] font-sans leading-relaxed">
                {rec.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ================================================================ */}
      {/* 6. 全8タイプ一覧（折りたたみ表示） */}
      {/* ================================================================ */}
      <section className="bg-white border border-[#F0E4CE] rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
        <button
          type="button"
          onClick={() => setShowAllTypes((prev) => !prev)}
          aria-expanded={showAllTypes}
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="space-y-0.5">
            <div className="text-[10px] font-mono font-bold text-[#8C694D] uppercase">
              ALL 8 SHOKORA TYPES
            </div>
            <div className="font-maru font-extrabold text-sm sm:text-base text-[#191919]">
              全8タイプの診断一覧を見る
            </div>
          </div>
          <span className="p-2 rounded-full bg-[#FFF9ED] border border-[#F0E4CE] text-[#5C4533]">
            {showAllTypes ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showAllTypes && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F0E4CE]">
            {SHOKORA_TYPE_ORDER.map((code) => {
              const t = SHOKORA_TYPES[code];
              const isCurrent = code === profile.code;
              return (
                <div
                  key={code}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                    isCurrent
                      ? "bg-[#FFF9ED] border-2 border-[#F6C744]"
                      : "bg-[#FFFDF7] border-[#F0E4CE]"
                  }`}
                >
                  <ShokoraTypeIcon
                    kind={t.iconKind}
                    accentColor={t.palette.accent}
                    softColor={t.palette.accentSoft}
                    size={46}
                    className="shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-[#FFF4C7] text-[#5C4533]">
                        {t.code}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-[#191919] text-[#F6C744]">
                          あなたのタイプ
                        </span>
                      )}
                    </div>
                    <div className="font-maru font-extrabold text-xs sm:text-sm text-[#191919]">
                      {t.name}
                    </div>
                    <p className="text-[11px] text-[#5C4533] font-sans leading-relaxed">
                      {t.catchphrase}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 最下部安全配置の広告（現行のしょこら検定結果画面と同等方針・回答中は一切なし） */}
      <div className="pt-2">
        <AdSenseAd slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME} />
      </div>
    </div>
  );
};
