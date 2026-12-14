export type DiagnosisAxisId = "A" | "B" | "C";

export type AxisPoleA = "F" | "D";
export type AxisPoleB = "P" | "I";
export type AxisPoleC = "S" | "M";
export type AxisPole = AxisPoleA | AxisPoleB | AxisPoleC;

export type ShokoraTypeCode =
  | "FPS"
  | "FPM"
  | "FIS"
  | "FIM"
  | "DPS"
  | "DPM"
  | "DIS"
  | "DIM";

export type ChoiceKey = "A" | "B" | "C" | "D";

export type ChoiceScore = -2 | -1 | 1 | 2;

export type ShokoraTypeIconKind =
  | "ambassador"
  | "navigator"
  | "moodmaker"
  | "hunter"
  | "chronicler"
  | "researcher"
  | "storyteller"
  | "keeper";

export interface AxisMetadata {
  id: DiagnosisAxisId;
  englishLabel: string;
  japaneseLabel: string;
  negativePole: {
    code: AxisPole;
    label: string;
    english: string;
    shortDescription: string;
  };
  positivePole: {
    code: AxisPole;
    label: string;
    english: string;
    shortDescription: string;
  };
}

export interface DiagnosisChoice {
  /** 内部識別子（原案A〜Dに対応・UIにはスコア非表示） */
  key: ChoiceKey;
  text: string;
  /** 内部採点用スコア（-2, -1, +1, +2） */
  score: ChoiceScore;
}

export interface DiagnosisQuestion {
  id: string;
  number: number;
  axis: DiagnosisAxisId;
  prompt: string;
  /**
   * 表示順に格納された4択（位置バイアスを防ぐため各軸内でバランス配置）
   */
  choices: [DiagnosisChoice, DiagnosisChoice, DiagnosisChoice, DiagnosisChoice];
}

export type DiagnosisAnswers = Record<string, ChoiceKey>;

export interface RecommendedContent {
  title: string;
  description: string;
  href: string;
  badge: string;
}

export interface ShokoraTypePalette {
  /** メインアクセント（文字・バッジ等） */
  accent: string;
  /** サブアクセント（装飾ライン等） */
  accentSoft: string;
  /** カード淡色背景 */
  tintBg: string;
  /** ボーダー色 */
  border: string;
  /** Canvas結果画像のグラデーション終点色 */
  canvasAccentBg: string;
}

export interface ShokoraTypeProfile {
  code: ShokoraTypeCode;
  number: string; // "01" .. "08"
  name: string;
  englishSubtitle: string;
  catchphrase: string;
  /** 120〜180文字程度の個別執筆による総合解説 */
  summary: string;
  /** 推し活で大切にすること */
  coreValue: string;
  /** 得意な楽しみ方 3項目 */
  strengths: [string, string, string];
  /** 自分らしい応援のコツ */
  supportTip: string;
  /** サイト内おすすめコンテンツ 2件 */
  recommendedContents: [RecommendedContent, RecommendedContent];
  iconKind: ShokoraTypeIconKind;
  palette: ShokoraTypePalette;
  /** 結果画像・SNS向けの短い一言（共有文にも活用） */
  shareHook: string;
}

export interface AxisScoreResult {
  axis: DiagnosisAxisId;
  /** 合計スコア（-8 〜 +8） */
  score: number;
  /** 判定された極 */
  winner: AxisPole;
  /** 0点タイブレークが適用されたか */
  tieBroken: boolean;
  /** タイブレーク根拠（デバッグ・透明性用） */
  tieBreakReason: "none" | "strong_choice_count" | "latest_max_abs" | "fixed_fallback";
  /** 負側（F/P/S）の比率 0〜100 */
  negativePercent: number;
  /** 正側（D/I/M）の比率 0〜100 */
  positivePercent: number;
  /** 選択された回答スコア内訳 */
  breakdown: { questionNumber: number; score: ChoiceScore }[];
}

export interface DiagnosisEvaluation {
  version: string;
  typeCode: ShokoraTypeCode;
  profile: ShokoraTypeProfile;
  axes: {
    A: AxisScoreResult;
    B: AxisScoreResult;
    C: AxisScoreResult;
  };
}
