import {
  SHOKORA_AXES,
  SHOKORA_TYPE_ORDER,
  SHOKORA_TYPE_QUESTIONS,
  SHOKORA_TYPE_VERSION,
  SHOKORA_TYPES,
} from "@/data/shokoraTypeData";
import type {
  AxisPole,
  AxisPoleA,
  AxisPoleB,
  AxisPoleC,
  AxisScoreResult,
  ChoiceScore,
  DiagnosisAnswers,
  DiagnosisAxisId,
  DiagnosisEvaluation,
  ShokoraTypeCode,
} from "@/types/shokoraType";

const MAX_AXIS_ABS = 8;

export function isValidShokoraTypeCode(value: string | null | undefined): value is ShokoraTypeCode {
  if (!value) return false;
  return (SHOKORA_TYPE_ORDER as readonly string[]).includes(value);
}

/**
 * 単一軸の決定論的採点・タイブレーク計算
 *
 * 1. 合計 score < 0 → 負側（F / P / S）、score > 0 → 正側（D / I / M）
 * 2. score === 0 の場合：
 *    a) その軸で絶対値が大きい選択（|score| === 2）の負側件数 vs 正側件数を比較
 *    b) それでも同点の場合、絶対値が最大（2、なければ1）の回答のうち
 *       最も設問番号が大きい（最新の判断）の符号を採用（左右完全対称・再現性100%）
 *    c) 万一のフォールバックとして固定ルール（負側 F / P / S）を適用
 */
function evaluateAxis(
  axisId: DiagnosisAxisId,
  answers: DiagnosisAnswers
): AxisScoreResult {
  const axisMeta = SHOKORA_AXES[axisId];
  const questions = SHOKORA_TYPE_QUESTIONS.filter((q) => q.axis === axisId).sort(
    (a, b) => a.number - b.number
  );

  const breakdown: { questionNumber: number; score: ChoiceScore }[] = [];
  let sum = 0;

  for (const q of questions) {
    const selectedKey = answers[q.id];
    const choice = q.choices.find((c) => c.key === selectedKey);
    if (!choice) {
      throw new Error(`Missing or invalid answer for question ${q.id}`);
    }
    sum += choice.score;
    breakdown.push({ questionNumber: q.number, score: choice.score });
  }

  let winner: AxisPole;
  let tieBroken = false;
  let tieBreakReason: AxisScoreResult["tieBreakReason"] = "none";

  if (sum < 0) {
    winner = axisMeta.negativePole.code;
  } else if (sum > 0) {
    winner = axisMeta.positivePole.code;
  } else {
    tieBroken = true;
    // Step 2a: 絶対値が大きい選択（|score| === 2）の比較
    const negStrongCount = breakdown.filter((b) => b.score === -2).length;
    const posStrongCount = breakdown.filter((b) => b.score === 2).length;

    if (negStrongCount !== posStrongCount) {
      winner =
        negStrongCount > posStrongCount
          ? axisMeta.negativePole.code
          : axisMeta.positivePole.code;
      tieBreakReason = "strong_choice_count";
    } else {
      // Step 2b: 絶対値最大の回答のうち最新（最大設問番号）の符号で決定
      const maxAbs = Math.max(...breakdown.map((b) => Math.abs(b.score)));
      const maxAbsItems = breakdown.filter((b) => Math.abs(b.score) === maxAbs);
      const latestMax = maxAbsItems[maxAbsItems.length - 1];

      if (latestMax) {
        winner =
          latestMax.score < 0
            ? axisMeta.negativePole.code
            : axisMeta.positivePole.code;
        tieBreakReason = "latest_max_abs";
      } else {
        winner = axisMeta.negativePole.code;
        tieBreakReason = "fixed_fallback";
      }
    }
  }

  // -8 -> neg 100% / pos 0%, 0 -> 50% / 50%, +8 -> neg 0% / pos 100%
  const positivePercent = Math.round(((sum + MAX_AXIS_ABS) / (MAX_AXIS_ABS * 2)) * 100);
  const negativePercent = 100 - positivePercent;

  return {
    axis: axisId,
    score: sum,
    winner,
    tieBroken,
    tieBreakReason,
    negativePercent,
    positivePercent,
    breakdown,
  };
}

/**
 * 全12問の回答から決定論的に8タイプを判定する
 */
export function evaluateShokoraType(answers: DiagnosisAnswers): DiagnosisEvaluation {
  const axisA = evaluateAxis("A", answers);
  const axisB = evaluateAxis("B", answers);
  const axisC = evaluateAxis("C", answers);

  const code = `${axisA.winner as AxisPoleA}${axisB.winner as AxisPoleB}${axisC.winner as AxisPoleC}` as ShokoraTypeCode;
  const profile = SHOKORA_TYPES[code];

  if (!profile) {
    throw new Error(`Unknown shokora type code: ${code}`);
  }

  return {
    version: SHOKORA_TYPE_VERSION,
    typeCode: code,
    profile,
    axes: {
      A: axisA,
      B: axisB,
      C: axisC,
    },
  };
}

/**
 * 共有URL（?type=FPS&v=1.0）から回答なしでタイプ詳細を閲覧する際の標準軸表示
 * ※個人の回答を保存・共有しない設計のため、代表プロファイル表示用
 */
export function buildSharedPreviewEvaluation(code: ShokoraTypeCode): DiagnosisEvaluation {
  const profile = SHOKORA_TYPES[code];
  const makePreviewAxis = (
    axis: DiagnosisAxisId,
    pole: AxisPole,
    isPositive: boolean
  ): AxisScoreResult => ({
    axis,
    score: isPositive ? 4 : -4,
    winner: pole,
    tieBroken: false,
    tieBreakReason: "none",
    negativePercent: isPositive ? 25 : 75,
    positivePercent: isPositive ? 75 : 25,
    breakdown: [],
  });

  return {
    version: SHOKORA_TYPE_VERSION,
    typeCode: code,
    profile,
    axes: {
      A: makePreviewAxis("A", code[0] as AxisPoleA, code[0] === "D"),
      B: makePreviewAxis("B", code[1] as AxisPoleB, code[1] === "I"),
      C: makePreviewAxis("C", code[2] as AxisPoleC, code[2] === "M"),
    },
  };
}

/**
 * 設問・配点・位置バランスの論理整合性を検証する（テスト・監査用）
 */
export function validateDiagnosisIntegrity(): {
  valid: boolean;
  errors: string[];
  positionBalance: Record<DiagnosisAxisId, number[]>;
} {
  const errors: string[] = [];

  if (SHOKORA_TYPE_QUESTIONS.length !== 12) {
    errors.push(`Expected 12 questions, got ${SHOKORA_TYPE_QUESTIONS.length}`);
  }

  const axisCounts: Record<DiagnosisAxisId, number> = { A: 0, B: 0, C: 0 };
  const positionBalance: Record<DiagnosisAxisId, number[]> = {
    A: [0, 0, 0, 0],
    B: [0, 0, 0, 0],
    C: [0, 0, 0, 0],
  };

  for (const q of SHOKORA_TYPE_QUESTIONS) {
    axisCounts[q.axis] += 1;
    const scores = q.choices.map((c) => c.score).sort((a, b) => a - b);
    if (scores.join(",") !== "-2,-1,1,2") {
      errors.push(`Question ${q.id} scores invalid: ${scores.join(",")}`);
    }
    q.choices.forEach((c, idx) => {
      positionBalance[q.axis][idx] += c.score;
    });
  }

  (["A", "B", "C"] as DiagnosisAxisId[]).forEach((axis) => {
    if (axisCounts[axis] !== 4) {
      errors.push(`Axis ${axis} expected 4 questions, got ${axisCounts[axis]}`);
    }
    if (positionBalance[axis].some((v) => v !== 0)) {
      errors.push(
        `Axis ${axis} position bias detected: [${positionBalance[axis].join(", ")}]`
      );
    }
  });

  if (Object.keys(SHOKORA_TYPES).length !== 8) {
    errors.push(`Expected 8 types, got ${Object.keys(SHOKORA_TYPES).length}`);
  }

  return {
    valid: errors.length === 0,
    errors,
    positionBalance,
  };
}
