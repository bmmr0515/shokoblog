"use client";

import React, { useEffect } from "react";
import type { ChoiceKey, DiagnosisQuestion } from "@/types/shokoraType";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

interface ShokoraTypeQuestionProps {
  question: DiagnosisQuestion;
  currentIndex: number;
  totalCount: number;
  selectedChoice: ChoiceKey | undefined;
  onSelectChoice: (choiceKey: ChoiceKey) => void;
  onPrev: () => void;
  onNext: () => void;
  onQuitToStart: () => void;
}

const DISPLAY_LABELS = ["1", "2", "3", "4"] as const;

export const ShokoraTypeQuestion: React.FC<ShokoraTypeQuestionProps> = ({
  question,
  currentIndex,
  totalCount,
  selectedChoice,
  onSelectChoice,
  onPrev,
  onNext,
  onQuitToStart,
}) => {
  const questionNumStr = String(currentIndex + 1).padStart(2, "0");
  const totalStr = String(totalCount).padStart(2, "0");
  const progressPercent = Math.round(((currentIndex + 1) / totalCount) * 100);
  const isLast = currentIndex === totalCount - 1;
  const canProceed = Boolean(selectedChoice);

  // キーボード操作（1〜4キーで選択、Enterで次へ）
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const choice = question.choices[idx];
        if (choice) {
          e.preventDefault();
          onSelectChoice(choice.key);
        }
      } else if (e.key === "Enter" && canProceed) {
        // ボタンにフォーカスがある場合は二重発火を防ぐ
        if (document.activeElement?.tagName === "BUTTON") return;
        e.preventDefault();
        onNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [question, canProceed, onSelectChoice, onNext]);

  return (
    <div className="max-w-[680px] mx-auto space-y-5 pb-6">
      {/* 上部バー：質問番号＆進捗プログレスバー */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-mono font-bold">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] text-[#8C694D] uppercase tracking-wider">
              QUESTION
            </span>
            <span className="text-xl sm:text-2xl font-black text-[#191919]">
              {questionNumStr}
            </span>
            <span className="text-xs text-[#8C694D]">/ {totalStr}</span>
          </div>

          <button
            type="button"
            onClick={onQuitToStart}
            className="text-[11px] font-sans font-bold text-[#8C694D] hover:text-[#191919] underline cursor-pointer"
          >
            トップへ戻る
          </button>
        </div>

        <div
          role="progressbar"
          aria-label="診断の進捗"
          aria-valuemin={1}
          aria-valuemax={totalCount}
          aria-valuenow={currentIndex + 1}
          className="w-full h-2.5 bg-[#F0E4CE] rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-gradient-to-r from-[#F6C744] to-[#E99A32] rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 質問＆4択カード（スマホで縦スクロールを最小限にするコンパクト設計） */}
      <section className="bg-white border-2 border-[#F0E4CE] rounded-3xl p-5 sm:p-8 shadow-sm space-y-5">
        <div className="space-y-1.5">
          <p className="text-[11px] font-mono font-bold text-[#E99A32] tracking-wider uppercase">
            Q{questionNumStr} // SELECT ONE THAT FITS YOU BEST
          </p>
          <h2
            id={`question-heading-${question.id}`}
            className="font-maru font-extrabold text-lg sm:text-xl text-[#191919] leading-snug"
          >
            {question.prompt}
          </h2>
        </div>

        <div
          role="radiogroup"
          aria-labelledby={`question-heading-${question.id}`}
          className="space-y-2.5"
        >
          {question.choices.map((choice, idx) => {
            const isSelected = selectedChoice === choice.key;
            return (
              <button
                key={choice.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectChoice(choice.key)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all flex items-center gap-3.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E99A32] focus-visible:ring-offset-2 ${
                  isSelected
                    ? "bg-[#FFF9ED] border-[#E99A32] shadow-xs"
                    : "bg-[#FFFDF7] border-[#F0E4CE] hover:border-[#F6C744] hover:bg-[#FFF9ED]/60"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-extrabold text-xs shrink-0 transition-colors ${
                    isSelected
                      ? "bg-[#E99A32] text-white"
                      : "bg-white border border-[#E6D5B8] text-[#8C694D]"
                  }`}
                >
                  {isSelected ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : (
                    DISPLAY_LABELS[idx]
                  )}
                </span>

                <span
                  className={`text-sm sm:text-base font-sans leading-snug ${
                    isSelected
                      ? "font-bold text-[#191919]"
                      : "font-semibold text-[#5C4533]"
                  }`}
                >
                  {choice.text}
                </span>
              </button>
            );
          })}
        </div>

        {/* 操作ボタン（戻る / 次へ） */}
        <div className="pt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onPrev}
            disabled={currentIndex === 0}
            className="px-4 sm:px-5 py-3 rounded-xl border border-[#F0E4CE] bg-white hover:bg-[#FFF9ED] text-[#5C4533] font-maru font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>戻る</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!canProceed}
            aria-disabled={!canProceed}
            className={`flex-1 sm:flex-none sm:min-w-[200px] px-6 py-3.5 rounded-xl font-maru font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors ${
              canProceed
                ? "bg-[#191919] hover:bg-[#5C4533] text-[#F6C744] hover:text-white shadow-sm cursor-pointer"
                : "bg-[#F0E4CE] text-[#9C856B] cursor-not-allowed"
            }`}
          >
            <span>{isLast ? "診断結果を見る" : "次へ"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {!canProceed && (
          <p className="text-[11px] text-[#8C694D] text-center font-sans">
            もっとも自分に近いものを1つ選ぶと次へ進めます
          </p>
        )}
      </section>
    </div>
  );
};
