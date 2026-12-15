"use client";

import React from "react";
import {
  SHOKORA_AXES,
  SHOKORA_TYPE_ORDER,
  SHOKORA_TYPE_VERSION,
  SHOKORA_TYPES,
} from "@/data/shokoraTypeData";
import { ShokoraTypeIcon } from "./ShokoraTypeIcon";
import { ArrowRight, Compass, RotateCcw, Sparkles } from "lucide-react";

interface ShokoraTypeStartProps {
  onStartFresh: () => void;
  savedProgressCount?: number;
  onResumeProgress?: () => void;
}

export const ShokoraTypeStart: React.FC<ShokoraTypeStartProps> = ({
  onStartFresh,
  savedProgressCount = 0,
  onResumeProgress,
}) => {
  const axes = [SHOKORA_AXES.A, SHOKORA_AXES.B, SHOKORA_AXES.C];

  return (
    <div className="max-w-[820px] mx-auto space-y-8 pb-6">
      {/* メインヒーローカード */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF9ED] via-[#FFFDF7] to-white border-2 border-[#F6C744] rounded-3xl p-6 sm:p-10 shadow-sm text-center space-y-6">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-56 h-56 bg-[#FFF4C7]/70 rounded-full blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 w-56 h-56 bg-[#FFF4C7]/60 rounded-full blur-3xl pointer-events-none"
        />

        <div className="relative space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-white border border-[#F0E4CE] rounded-full text-[11px] font-mono font-bold text-[#8C694D] shadow-2xs">
            <Compass className="w-3.5 h-3.5 text-[#E99A32]" />
            <span>SHOKORA TYPE DIAGNOSIS // Ver.{SHOKORA_TYPE_VERSION}</span>
          </div>

          <h2 className="text-4xl sm:text-5xl font-mono font-black tracking-tight text-[#191919] leading-none pt-1">
            SHOKORA TYPE
          </h2>

          <p className="text-lg sm:text-2xl font-maru font-extrabold text-[#5C4533]">
            あなたはどんなしょこらタイプ？
          </p>

          <p className="text-xs sm:text-sm text-[#5C4533] font-sans font-medium leading-relaxed max-w-[520px] mx-auto">
            12の質問から、あなたの推し活スタイルを8タイプで分析。
            <br className="hidden sm:inline" />
            ファン歴や知識量に関係なく、あなたらしい応援のかたちを見つけられます。
          </p>
        </div>

        {/* 特徴バッジ */}
        <div className="relative flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono font-bold text-[#5C4533]">
          <span className="px-3 py-1 bg-[#FFF4C7] border border-[#F6C744]/50 rounded-full">
            全12問・約2分
          </span>
          <span className="px-3 py-1 bg-white border border-[#F0E4CE] rounded-full">
            3軸×8タイプ分析
          </span>
          <span className="px-3 py-1 bg-white border border-[#F0E4CE] rounded-full">
            結果画像保存＆X共有対応
          </span>
          <span className="px-3 py-1 bg-white border border-[#F0E4CE] rounded-full">
            ログイン不要・無料
          </span>
        </div>

        {/* 開始CTA */}
        <div className="relative pt-2 flex flex-col items-center gap-3">
          {savedProgressCount > 0 && onResumeProgress ? (
            <>
              <button
                type="button"
                onClick={onResumeProgress}
                className="w-full sm:w-auto min-w-[260px] px-8 py-4 bg-[#191919] hover:bg-[#5C4533] text-[#F6C744] hover:text-white font-maru font-extrabold text-base sm:text-lg rounded-2xl shadow-md transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>前回の続きから診断する（{savedProgressCount}/12回答済）</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={onStartFresh}
                className="px-5 py-2.5 bg-[#FFF9ED] hover:bg-[#FFF4C7] text-[#5C4533] border border-[#F0E4CE] font-maru font-bold text-xs sm:text-sm rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>最初からやり直す</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onStartFresh}
              className="w-full sm:w-auto min-w-[260px] px-9 py-4 bg-[#191919] hover:bg-[#5C4533] text-[#F6C744] hover:text-white font-maru font-extrabold text-base sm:text-lg rounded-2xl shadow-md transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>診断をはじめる</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 非公式企画＆プライバシー注記 */}
        <div className="relative pt-3 border-t border-[#F0E4CE] text-[11px] text-[#8C694D] font-sans leading-relaxed max-w-[600px] mx-auto space-y-1">
          <p>
            ※本企画は＝LOVE 瀧脇笙古さんを応援する非公式ファンサイト「しょこらの部屋」のエンターテインメント診断です。心理学的・医学的な性格判定や本人の性格を示すものではありません。
          </p>
          <p>
            ※回答はご利用端末のブラウザ内でのみ処理され、個人単位の回答履歴がサーバーへ送信・保存されることはありません。
          </p>
        </div>
      </section>

      {/* 3つの分析軸ガイド */}
      <section className="bg-white border border-[#F0E4CE] rounded-2xl p-5 sm:p-7 space-y-4 shadow-2xs">
        <div className="border-b border-[#F0E4CE] pb-3 space-y-1">
          <div className="text-[10px] font-mono font-bold text-[#E99A32] uppercase tracking-wider">
            3 DIMENSIONS ANALYSIS
          </div>
          <h3 className="font-maru font-extrabold text-base sm:text-lg text-[#191919]">
            あなたの推し活を3つの軸で見つめます
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {axes.map((axis) => (
            <div
              key={axis.id}
              className="p-4 bg-[#FFF9ED] border border-[#F0E4CE] rounded-xl space-y-2"
            >
              <div className="text-[10px] font-mono font-bold text-[#8C694D] uppercase">
                AXIS {axis.id} // {axis.japaneseLabel}
              </div>
              <div className="flex items-center justify-between gap-2 font-maru font-extrabold text-sm text-[#191919]">
                <span className="px-2 py-0.5 bg-white border border-[#F0E4CE] rounded-md">
                  {axis.negativePole.code}：{axis.negativePole.label}
                </span>
                <span className="text-[10px] font-mono text-[#E99A32]">vs</span>
                <span className="px-2 py-0.5 bg-white border border-[#F0E4CE] rounded-md">
                  {axis.positivePole.code}：{axis.positivePole.label}
                </span>
              </div>
              <p className="text-[11px] text-[#5C4533] font-sans leading-relaxed">
                {axis.negativePole.shortDescription}か、{axis.positivePole.shortDescription}か。
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 8タイプ一覧プレビュー */}
      <section className="bg-white border border-[#F0E4CE] rounded-2xl p-5 sm:p-7 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E4CE] pb-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#E99A32] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ALL 8 SHOKORA TYPES</span>
            </div>
            <h3 className="font-maru font-extrabold text-base sm:text-lg text-[#191919]">
              診断で出会える8つの推し活タイプ
            </h3>
          </div>
          <span className="text-[11px] font-mono font-bold text-[#8C694D]">
            どのタイプにも優劣はありません
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SHOKORA_TYPE_ORDER.map((code) => {
            const type = SHOKORA_TYPES[code];
            return (
              <div
                key={code}
                className="flex items-center gap-3 p-3 rounded-xl border border-[#F0E4CE] bg-[#FFFDF7]"
              >
                <ShokoraTypeIcon
                  kind={type.iconKind}
                  accentColor={type.palette.accent}
                  softColor={type.palette.accentSoft}
                  size={48}
                  className="shrink-0"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-[#FFF4C7] text-[#5C4533]">
                      {type.code}
                    </span>
                    <span className="text-[10px] font-mono text-[#8C694D]">
                      TYPE {type.number}
                    </span>
                  </div>
                  <div className="font-maru font-extrabold text-xs sm:text-sm text-[#191919] truncate">
                    {type.name}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
