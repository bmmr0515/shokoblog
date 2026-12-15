"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  SHOKORA_TYPE_QUESTIONS,
  SHOKORA_TYPE_VERSION,
} from "@/data/shokoraTypeData";
import {
  buildSharedPreviewEvaluation,
  evaluateShokoraType,
  isValidShokoraTypeCode,
} from "@/lib/shokoraTypeEngine";
import {
  trackDiagnosisComplete,
  trackDiagnosisStart,
} from "@/lib/shokoraTypeAnalytics";
import type {
  ChoiceKey,
  DiagnosisAnswers,
  DiagnosisEvaluation,
} from "@/types/shokoraType";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShokoraTypeStart } from "@/components/shokora-type/ShokoraTypeStart";
import { ShokoraTypeQuestion } from "@/components/shokora-type/ShokoraTypeQuestion";
import { ShokoraTypeResult } from "@/components/shokora-type/ShokoraTypeResult";
import { Compass } from "lucide-react";

const STORAGE_KEY = `shokora_type_progress_v${SHOKORA_TYPE_VERSION}`;

interface StoredProgress {
  currentIndex: number;
  answers: DiagnosisAnswers;
}

type ViewMode = "start" | "question" | "result";

export function ShokoraTypeView() {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<ViewMode>("start");
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<DiagnosisAnswers>({});
  const [evaluation, setEvaluation] = useState<DiagnosisEvaluation | null>(null);
  const [isSharedPreview, setIsSharedPreview] = useState<boolean>(false);
  const [savedProgress, setSavedProgress] = useState<StoredProgress | null>(null);

  // 初期化：共有URL (?type=XXX) または途中保存データの復元
  useEffect(() => {
    const typeParam = searchParams.get("type")?.toUpperCase();
    if (isValidShokoraTypeCode(typeParam)) {
      setEvaluation(buildSharedPreviewEvaluation(typeParam));
      setIsSharedPreview(true);
      setMode("result");
      return;
    }

    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredProgress;
      if (
        parsed &&
        typeof parsed.currentIndex === "number" &&
        parsed.answers &&
        Object.keys(parsed.answers).length > 0 &&
        parsed.currentIndex >= 0 &&
        parsed.currentIndex < SHOKORA_TYPE_QUESTIONS.length
      ) {
        setSavedProgress(parsed);
      }
    } catch {
      // sessionStorage 不可環境では無視
    }
  }, [searchParams]);

  const persistProgress = useCallback(
    (nextIndex: number, nextAnswers: DiagnosisAnswers) => {
      try {
        const data: StoredProgress = {
          currentIndex: nextIndex,
          answers: nextAnswers,
        };
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // ignore
      }
    },
    []
  );

  const clearProgress = useCallback(() => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setSavedProgress(null);
  }, []);

  const clearUrlQuery = useCallback(() => {
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const handleStartFresh = useCallback(() => {
    clearProgress();
    clearUrlQuery();
    setAnswers({});
    setCurrentIndex(0);
    setEvaluation(null);
    setIsSharedPreview(false);
    setMode("question");
    trackDiagnosisStart();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [clearProgress, clearUrlQuery]);

  const handleResumeProgress = useCallback(() => {
    if (!savedProgress) {
      handleStartFresh();
      return;
    }
    clearUrlQuery();
    setAnswers(savedProgress.answers);
    setCurrentIndex(savedProgress.currentIndex);
    setEvaluation(null);
    setIsSharedPreview(false);
    setMode("question");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [savedProgress, handleStartFresh, clearUrlQuery]);

  const handleSelectChoice = useCallback(
    (choiceKey: ChoiceKey) => {
      const question = SHOKORA_TYPE_QUESTIONS[currentIndex];
      if (!question) return;
      setAnswers((prev) => {
        const next = { ...prev, [question.id]: choiceKey };
        persistProgress(currentIndex, next);
        return next;
      });
    },
    [currentIndex, persistProgress]
  );

  const handlePrev = useCallback(() => {
    if (currentIndex <= 0) return;
    const prevIdx = currentIndex - 1;
    setCurrentIndex(prevIdx);
    persistProgress(prevIdx, answers);
  }, [currentIndex, answers, persistProgress]);

  const handleNext = useCallback(() => {
    const question = SHOKORA_TYPE_QUESTIONS[currentIndex];
    if (!question || !answers[question.id]) return;

    if (currentIndex < SHOKORA_TYPE_QUESTIONS.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      persistProgress(nextIdx, answers);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // 全12問完了：決定論的採点
    const result = evaluateShokoraType(answers);
    clearProgress();
    setEvaluation(result);
    setIsSharedPreview(false);
    setMode("result");
    trackDiagnosisComplete(result.typeCode);

    // URLにタイプIDとバージョンのみ反映（個人の回答内容は一切含めない）
    if (typeof window !== "undefined") {
      const nextUrl = `${window.location.pathname}?type=${result.typeCode}&v=${SHOKORA_TYPE_VERSION}`;
      window.history.replaceState(null, "", nextUrl);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentIndex, answers, persistProgress, clearProgress]);

  const handleQuitToStart = useCallback(() => {
    if (Object.keys(answers).length > 0) {
      setSavedProgress({ currentIndex, answers });
    }
    setMode("start");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [answers, currentIndex]);

  const currentQuestion = SHOKORA_TYPE_QUESTIONS[currentIndex];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 space-y-7 py-2">
      <Breadcrumbs items={[{ label: "しょこらタイプ診断" }]} />

      {/* ページヘッダー */}
      <div className="border-b-2 border-[#191919] pb-4 space-y-1">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#8C694D] uppercase">
          <Compass className="w-4 h-4 text-[#E99A32]" />
          <span>SHOKORA TYPE DIAGNOSIS</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="text-2xl sm:text-4xl font-maru font-extrabold tracking-tight text-[#191919]">
            しょこらタイプ診断
          </h1>
          <span className="text-xs sm:text-sm font-maru font-bold text-[#8C694D]">
            あなたはどんなしょこらタイプ？（全12問・8タイプ分析）
          </span>
        </div>
      </div>

      {mode === "start" && (
        <ShokoraTypeStart
          onStartFresh={handleStartFresh}
          savedProgressCount={
            savedProgress ? Object.keys(savedProgress.answers).length : 0
          }
          onResumeProgress={handleResumeProgress}
        />
      )}

      {mode === "question" && currentQuestion && (
        <ShokoraTypeQuestion
          question={currentQuestion}
          currentIndex={currentIndex}
          totalCount={SHOKORA_TYPE_QUESTIONS.length}
          selectedChoice={answers[currentQuestion.id]}
          onSelectChoice={handleSelectChoice}
          onPrev={handlePrev}
          onNext={handleNext}
          onQuitToStart={handleQuitToStart}
        />
      )}

      {mode === "result" && evaluation && (
        <ShokoraTypeResult
          evaluation={evaluation}
          isSharedPreview={isSharedPreview}
          onRetry={handleStartFresh}
        />
      )}
    </div>
  );
}
