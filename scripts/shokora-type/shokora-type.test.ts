import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const twitterText: {
  parseTweet: (text: string) => { weightedLength: number; valid: boolean };
} = require("twitter-text");
import {
  SHOKORA_TYPE_ORDER,
  SHOKORA_TYPE_QUESTIONS,
  SHOKORA_TYPE_VERSION,
  SHOKORA_TYPES,
} from "../../src/data/shokoraTypeData";
import {
  evaluateShokoraType,
  validateDiagnosisIntegrity,
} from "../../src/lib/shokoraTypeEngine";
import {
  buildShokoraTypeShareText,
  buildShokoraTypeXIntentUrl,
} from "../../src/lib/shokoraTypeShare";
import type { ChoiceKey, DiagnosisAnswers, ShokoraTypeCode } from "../../src/types/shokoraType";

function buildAnswersForPattern(
  axisAChoices: [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey],
  axisBChoices: [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey],
  axisCChoices: [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey]
): DiagnosisAnswers {
  const answers: DiagnosisAnswers = {};
  const qA = SHOKORA_TYPE_QUESTIONS.filter((q) => q.axis === "A");
  const qB = SHOKORA_TYPE_QUESTIONS.filter((q) => q.axis === "B");
  const qC = SHOKORA_TYPE_QUESTIONS.filter((q) => q.axis === "C");
  qA.forEach((q, idx) => (answers[q.id] = axisAChoices[idx]));
  qB.forEach((q, idx) => (answers[q.id] = axisBChoices[idx]));
  qC.forEach((q, idx) => (answers[q.id] = axisCChoices[idx]));
  return answers;
}

test("1. 設問・配点・位置バランス整合性: 全12問・各軸4問・選択肢4択・位置バイアス0", () => {
  const result = validateDiagnosisIntegrity();
  assert.equal(result.valid, true, result.errors.join("; "));
  assert.deepEqual(result.positionBalance.A, [0, 0, 0, 0]);
  assert.deepEqual(result.positionBalance.B, [0, 0, 0, 0]);
  assert.deepEqual(result.positionBalance.C, [0, 0, 0, 0]);
});

test("2. 8タイプすべての到達可能性をテスト用回答パターン自動生成で検証", () => {
  const reached = new Set<ShokoraTypeCode>();

  const axisCombinations: {
    poleA: "F" | "D";
    choicesA: [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey];
    poleB: "P" | "I";
    choicesB: [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey];
    poleC: "S" | "M";
    choicesC: [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey];
  }[] = [];

  const aOpts: ["F" | "D", [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey]][] = [
    ["F", ["A", "B", "A", "B"]], // -6
    ["D", ["C", "D", "C", "D"]], // +6
  ];
  const bOpts: ["P" | "I", [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey]][] = [
    ["P", ["A", "A", "B", "B"]], // -6
    ["I", ["D", "C", "D", "C"]], // +6
  ];
  const cOpts: ["S" | "M", [ChoiceKey, ChoiceKey, ChoiceKey, ChoiceKey]][] = [
    ["S", ["B", "A", "B", "A"]], // -6
    ["M", ["C", "D", "D", "C"]], // +6
  ];

  for (const [poleA, choicesA] of aOpts) {
    for (const [poleB, choicesB] of bOpts) {
      for (const [poleC, choicesC] of cOpts) {
        axisCombinations.push({ poleA, choicesA, poleB, choicesB, poleC, choicesC });
      }
    }
  }

  for (const combo of axisCombinations) {
    const answers = buildAnswersForPattern(combo.choicesA, combo.choicesB, combo.choicesC);
    const evalResult = evaluateShokoraType(answers);
    const expectedCode = `${combo.poleA}${combo.poleB}${combo.poleC}` as ShokoraTypeCode;
    assert.equal(evalResult.typeCode, expectedCode);
    assert.equal(evalResult.profile.code, expectedCode);
    reached.add(evalResult.typeCode);
  }

  assert.equal(reached.size, 8);
  for (const code of SHOKORA_TYPE_ORDER) {
    assert.equal(reached.has(code), true, `Type ${code} was not reached`);
  }
});

test("3. 再現性（決定論）: 同一回答で複数回評価しても必ず同じ結果・スコアを返す", () => {
  const answers = buildAnswersForPattern(
    ["A", "C", "D", "B"],
    ["D", "B", "C", "A"],
    ["C", "A", "D", "B"]
  );
  const first = evaluateShokoraType(answers);
  for (let i = 0; i < 20; i++) {
    const next = evaluateShokoraType(answers);
    assert.deepEqual(next, first);
  }
});

test("4. 0点時タイブレーク: 対称かつ決定論的に必ず一意決定される", () => {
  // 軸A: Q1=A(-2), Q4=B(-1), Q7=C(+1), Q10=D(+2) -> 合計0, |2|最新はQ10(+2) -> D
  // 軸B: Q2=D(+2), Q5=C(+1), Q8=B(-1), Q11=A(-2) -> 合計0, |2|最新はQ11(-2) -> P
  // 軸C: Q3=B(-1), Q6=C(+1), Q9=B(-1), Q12=C(+1) -> 合計0, |1|最新はQ12(+1) -> M
  const zeroTieAnswers = buildAnswersForPattern(
    ["A", "B", "C", "D"],
    ["D", "C", "B", "A"],
    ["B", "C", "B", "C"]
  );
  const result = evaluateShokoraType(zeroTieAnswers);
  assert.equal(result.axes.A.score, 0);
  assert.equal(result.axes.A.tieBroken, true);
  assert.equal(result.axes.A.winner, "D");

  assert.equal(result.axes.B.score, 0);
  assert.equal(result.axes.B.tieBroken, true);
  assert.equal(result.axes.B.winner, "P");

  assert.equal(result.axes.C.score, 0);
  assert.equal(result.axes.C.tieBroken, true);
  assert.equal(result.axes.C.winner, "M");

  assert.equal(result.typeCode, "DPM");
  assert.equal(result.axes.A.negativePercent, 50);
  assert.equal(result.axes.A.positivePercent, 50);
});

test("5. 回答変更後の再計算と3軸グラフ比率の整合性", () => {
  const baseAnswers = buildAnswersForPattern(
    ["A", "A", "A", "A"], // -8 -> F 100% / D 0%
    ["A", "A", "A", "A"], // -8 -> P 100% / I 0%
    ["A", "A", "A", "A"]  // -8 -> S 100% / M 0%
  );
  const res1 = evaluateShokoraType(baseAnswers);
  assert.equal(res1.typeCode, "FPS");
  assert.equal(res1.axes.A.score, -8);
  assert.equal(res1.axes.A.negativePercent, 100);
  assert.equal(res1.axes.A.positivePercent, 0);

  // 軸Aの回答をすべてD(+2)へ変更 -> +8 -> D 100%, タイプがDPSへ再計算される
  const modifiedAnswers: DiagnosisAnswers = {
    ...baseAnswers,
    Q1: "D",
    Q4: "D",
    Q7: "D",
    Q10: "D",
  };
  const res2 = evaluateShokoraType(modifiedAnswers);
  assert.equal(res2.typeCode, "DPS");
  assert.equal(res2.axes.A.score, 8);
  assert.equal(res2.axes.A.negativePercent, 0);
  assert.equal(res2.axes.A.positivePercent, 100);
});

test("6. 8タイプの文章品質とX共有文のtwitter-text 280重み・URL仕様検証", () => {
  for (const code of SHOKORA_TYPE_ORDER) {
    const profile = SHOKORA_TYPES[code];
    const summaryLen = Array.from(profile.summary).length;
    assert.ok(
      summaryLen >= 120 && summaryLen <= 190,
      `Type ${code} summary length ${summaryLen} out of range`
    );
    assert.equal(profile.strengths.length, 3);
    assert.equal(profile.recommendedContents.length, 2);

    const share = buildShokoraTypeShareText(code, SHOKORA_TYPE_VERSION);
    const parsed = twitterText.parseTweet(share.shareText);
    assert.equal(parsed.valid, true, `Type ${code} tweet invalid: ${parsed.weightedLength}`);
    assert.ok(parsed.weightedLength <= 280);
    assert.equal(share.withinLimit, true);

    // URLにタイプIDとバージョンのみ含まれ、個人回答を含まない
    const parsedUrl = new URL(share.shareUrl);
    assert.equal(parsedUrl.pathname, "/shokora-type");
    assert.equal(parsedUrl.searchParams.get("type"), code);
    assert.equal(parsedUrl.searchParams.get("v"), SHOKORA_TYPE_VERSION);
    assert.deepEqual([...parsedUrl.searchParams.keys()].sort(), ["type", "v"]);

    const intentUrl = buildShokoraTypeXIntentUrl(share.shareText);
    assert.ok(intentUrl.startsWith("https://twitter.com/intent/tweet?text="));
  }
});
