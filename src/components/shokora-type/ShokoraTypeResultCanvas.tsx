"use client";

import React, { useEffect, useRef, useState } from "react";
import { SHOKORA_AXES, SHOKORA_TYPE_VERSION } from "@/data/shokoraTypeData";
import { trackDiagnosisSaveImage } from "@/lib/shokoraTypeAnalytics";
import type {
  DiagnosisEvaluation,
  ShokoraTypeIconKind,
} from "@/types/shokoraType";
import { Download, Share, Image as ImageIcon } from "lucide-react";

interface ShokoraTypeResultCanvasProps {
  evaluation: DiagnosisEvaluation;
}

const CANVAS_WIDTH = 1080;
const CANVAS_HEIGHT = 1350;

function resolveMaruFontFamily(): string {
  if (typeof window === "undefined") {
    return "'Hiragino Maru Gothic ProN', 'Zen Maru Gothic', sans-serif";
  }
  const maruVar = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-maru-gothic")
    .trim();
  const base = maruVar ? `${maruVar}, ` : "";
  return `${base}'Zen Maru Gothic', 'Hiragino Maru Gothic ProN', 'Hiragino Sans', 'Yu Gothic', 'Noto Sans JP', sans-serif`;
}

function drawFittedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  maxWidth: number,
  initialSize: number,
  minSize: number,
  weight: string,
  fontFamily: string,
  color: string
) {
  let size = initialSize;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  ctx.fillText(text, centerX, y);
}

function wrapJapaneseText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let current = "";

  for (const ch of chars) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length === maxLines - 1) {
        break;
      }
    } else {
      current = test;
    }
  }
  if (current) {
    const remainingStart = lines.join("").length;
    const rest = text.slice(remainingStart);
    if (lines.length === maxLines - 1 && ctx.measureText(rest).width > maxWidth) {
      let trimmed = rest;
      while (
        trimmed.length > 1 &&
        ctx.measureText(`${trimmed}…`).width > maxWidth
      ) {
        trimmed = trimmed.slice(0, -1);
      }
      lines.push(`${trimmed}…`);
    } else {
      lines.push(rest);
    }
  }
  return lines;
}

function drawTypeCanvasIcon(
  ctx: CanvasRenderingContext2D,
  kind: ShokoraTypeIconKind,
  cx: number,
  cy: number,
  radius: number,
  accent: string,
  soft: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  const scale = radius / 48;
  ctx.scale(scale, scale);

  // メダリオン外円
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = soft;
  ctx.stroke();

  // 内側点線円
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawFourPointStar = (sx: number, sy: number, rOuter: number, rInner: number, fill: string) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const angle = (Math.PI / 4) * i - Math.PI / 2;
      const px = sx + Math.cos(angle) * r;
      const py = sy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };

  if (kind === "ambassador") {
    // フラッグ＆スター
    ctx.beginPath();
    ctx.moveTo(-16, 20);
    ctx.lineTo(-16, -20);
    ctx.moveTo(-22, 20);
    ctx.lineTo(-10, 20);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-16, -19);
    ctx.lineTo(17, -10);
    ctx.lineTo(-16, 2);
    ctx.closePath();
    ctx.fillStyle = `${soft}80`;
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 1.8;
    drawFourPointStar(12, -19, 8, 2.5, soft);
  } else if (kind === "navigator") {
    // 羅針盤コンパス
    ctx.fillStyle = `${soft}33`;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(0, -16);
    ctx.moveTo(0, 16);
    ctx.lineTo(0, 21);
    ctx.moveTo(-21, 0);
    ctx.lineTo(-16, 0);
    ctx.moveTo(16, 0);
    ctx.lineTo(21, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 15);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(5, 0);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fillStyle = soft;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "moodmaker") {
    // 太陽＆音符
    ctx.fillStyle = `${soft}88`;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI / 4) * i;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 18, Math.sin(angle) * 18);
      ctx.lineTo(Math.cos(angle) * 24, Math.sin(angle) * 24);
      ctx.stroke();
    }

    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-4, -5);
    ctx.lineTo(5, -7);
    ctx.lineTo(5, 2);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-5.5, 4.5, 2.2, 0, Math.PI * 2);
    ctx.arc(3.5, 2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "hunter") {
    // プリズムスター
    drawFourPointStar(0, 0, 25, 7, `${soft}77`);
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.6;
    drawFourPointStar(18, -17, 6, 2, accent);
  } else if (kind === "chronicler") {
    // 記録書＆羽ペン
    ctx.fillStyle = `${soft}40`;
    ctx.beginPath();
    ctx.roundRect(-20, -21, 31, 42, 4);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(3, -10);
    ctx.moveTo(-12, -1);
    ctx.lineTo(1, -1);
    ctx.moveTo(-12, 8);
    ctx.lineTo(-2, 8);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(3, 17);
    ctx.lineTo(20, -7);
    ctx.lineTo(13, -12);
    ctx.lineTo(-2, 11);
    ctx.lineTo(-3, 19);
    ctx.closePath();
    ctx.fillStyle = `${soft}BB`;
    ctx.fill();
    ctx.stroke();
  } else if (kind === "researcher") {
    // ルーペ＆星
    ctx.fillStyle = `${soft}44`;
    ctx.beginPath();
    ctx.arc(-4, -4, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(9, 9);
    ctx.lineTo(21, 21);
    ctx.stroke();

    ctx.lineWidth = 1.8;
    drawFourPointStar(-4, -4, 9, 3, "#FFFFFF");
  } else if (kind === "storyteller") {
    // 開いた本＆光
    ctx.fillStyle = `${soft}50`;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(-12, -14, -22, -10);
    ctx.lineTo(-22, 16);
    ctx.quadraticCurveTo(-12, 12, 0, 17);
    ctx.quadraticCurveTo(12, 12, 22, 16);
    ctx.lineTo(22, -10);
    ctx.quadraticCurveTo(12, -14, 0, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 17);
    ctx.moveTo(0, -24);
    ctx.lineTo(0, -17);
    ctx.moveTo(-11, -21);
    ctx.lineTo(-7, -16);
    ctx.moveTo(11, -21);
    ctx.lineTo(7, -16);
    ctx.stroke();
  } else {
    // keeper: しおり＆星
    ctx.fillStyle = `${soft}60`;
    ctx.beginPath();
    ctx.moveTo(-15, -22);
    ctx.lineTo(15, -22);
    ctx.lineTo(15, 22);
    ctx.lineTo(0, 12);
    ctx.lineTo(-15, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 1.8;
    drawFourPointStar(0, -4, 10, 3.2, "#FFFFFF");
  }

  ctx.restore();
}

function drawTypeBackgroundDecoration(
  ctx: CanvasRenderingContext2D,
  kind: ShokoraTypeIconKind,
  accent: string,
  soft: string
) {
  ctx.save();
  // タイプ別に控えめで上品な幾何学背景装飾を描画
  ctx.strokeStyle = soft;
  ctx.fillStyle = soft;

  if (kind === "ambassador" || kind === "moodmaker") {
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(960, 140, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(110, 1220, 180, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "navigator" || kind === "researcher") {
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(950, 160, 150, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(950, 160, 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(130, 1190, 140, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === "hunter" || kind === "keeper") {
    ctx.globalAlpha = 0.26;
    const spots = [
      [140, 170, 18],
      [940, 210, 24],
      [910, 1170, 20],
      [170, 1180, 14],
    ];
    for (const [x, y, r] of spots) {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.35, y - r * 0.35);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x + r * 0.35, y + r * 0.35);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.35, y + r * 0.35);
      ctx.lineTo(x - r, y);
      ctx.lineTo(x - r * 0.35, y - r * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // chronicler / storyteller: 繊細な斜線コーナー
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(860 + i * 38, 40);
      ctx.lineTo(1040, 220 - i * 38);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(40, 1130 + i * 38);
      ctx.lineTo(220 - i * 38, 1310);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export const ShokoraTypeResultCanvas: React.FC<ShokoraTypeResultCanvasProps> = ({
  evaluation,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [canNativeFileShare, setCanNativeFileShare] = useState(false);

  const { profile, axes } = evaluation;

  useEffect(() => {
    let cancelled = false;
    let createdObjectUrl: string | null = null;

    const renderImage = async () => {
      // Webフォントの読み込み完了を待機し、日本語文字化け・フォント置換を防止
      if (typeof document !== "undefined" && document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore
        }
      }
      if (cancelled) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = CANVAS_WIDTH;
      canvas.height = CANVAS_HEIGHT;

      const maruFont = resolveMaruFontFamily();
      const monoFont = "'SFMono-Regular', 'Menlo', 'Monaco', 'Courier New', monospace";

      // 1. 背景グラデーション（クリーム×タイプ別淡色）
      const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      bgGrad.addColorStop(0, "#FFFDF7");
      bgGrad.addColorStop(0.55, profile.palette.tintBg);
      bgGrad.addColorStop(1, profile.palette.canvasAccentBg);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // 2. タイプ固有背景装飾
      drawTypeBackgroundDecoration(
        ctx,
        profile.iconKind,
        profile.palette.accent,
        profile.palette.accentSoft
      );

      // 3. 上品な二重フレーム
      ctx.strokeStyle = profile.palette.accentSoft;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(38, 38, CANVAS_WIDTH - 76, CANVAS_HEIGHT - 76, 40);
      ctx.stroke();

      ctx.strokeStyle = "#E6D5B8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(56, 56, CANVAS_WIDTH - 112, CANVAS_HEIGHT - 112, 30);
      ctx.stroke();

      // 4. ヘッダー（SHOKORA TYPE / サイト名）
      ctx.textAlign = "center";
      ctx.fillStyle = "#8C694D";
      ctx.font = `700 22px ${monoFont}`;
      ctx.fillText(
        `SHOKORA TYPE DIAGNOSIS  //  Ver.${SHOKORA_TYPE_VERSION}`,
        CANVAS_WIDTH / 2,
        122
      );

      ctx.fillStyle = "#191919";
      ctx.font = `900 42px ${monoFont}`;
      ctx.fillText("SHOKORA TYPE", CANVAS_WIDTH / 2, 174);

      // タイプ番号ピル
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH / 2 - 190, 200, 380, 50, 25);
      ctx.fill();
      ctx.strokeStyle = profile.palette.border;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = profile.palette.accent;
      ctx.font = `800 22px ${monoFont}`;
      ctx.fillText(
        `TYPE ${profile.number} / 08   [ ${profile.code} ]`,
        CANVAS_WIDTH / 2,
        233
      );

      // 5. メイン結果カード（中央白カード）
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(96, 286, CANVAS_WIDTH - 192, 535, 36);
      ctx.fill();
      ctx.strokeStyle = profile.palette.border;
      ctx.lineWidth = 4;
      ctx.stroke();

      // オリジナルアイコン
      drawTypeCanvasIcon(
        ctx,
        profile.iconKind,
        CANVAS_WIDTH / 2,
        408,
        82,
        profile.palette.accent,
        profile.palette.accentSoft
      );

      // 英語サブタイトル
      ctx.fillStyle = "#8C694D";
      ctx.font = `700 21px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.fillText(profile.englishSubtitle, CANVAS_WIDTH / 2, 540);

      // タイプ名（最大幅内に自動フィット）
      drawFittedCenteredText(
        ctx,
        profile.name,
        CANVAS_WIDTH / 2,
        626,
        CANVAS_WIDTH - 260,
        62,
        40,
        "900",
        maruFont,
        "#191919"
      );

      // ゴールドアンダーライン
      ctx.fillStyle = profile.palette.accentSoft;
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH / 2 - 110, 654, 220, 6, 3);
      ctx.fill();

      // キャッチコピー（自動折り返し・最大2行）
      ctx.fillStyle = "#5C4533";
      ctx.font = `700 28px ${maruFont}`;
      const catchLines = wrapJapaneseText(
        ctx,
        profile.catchphrase,
        CANVAS_WIDTH - 280,
        2
      );
      catchLines.forEach((line, i) => {
        ctx.fillText(line, CANVAS_WIDTH / 2, 718 + i * 44);
      });

      // 6. 3軸の傾向セクション
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(96, 854, CANVAS_WIDTH - 192, 314, 30);
      ctx.fill();
      ctx.strokeStyle = "#F0E4CE";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#8C694D";
      ctx.font = `700 20px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.fillText("3-AXIS TENDENCY BALANCE", CANVAS_WIDTH / 2, 902);

      const axisList = [
        { meta: SHOKORA_AXES.A, result: axes.A },
        { meta: SHOKORA_AXES.B, result: axes.B },
        { meta: SHOKORA_AXES.C, result: axes.C },
      ];

      axisList.forEach((item, index) => {
        const rowY = 958 + index * 78;
        const barX = 290;
        const barW = 500;
        const barH = 18;
        const isNegWin = item.result.winner === item.meta.negativePole.code;

        // 左極ラベル
        ctx.textAlign = "right";
        ctx.fillStyle = isNegWin ? profile.palette.accent : "#8C694D";
        ctx.font = `${isNegWin ? "900" : "700"} 23px ${maruFont}`;
        ctx.fillText(
          `${item.meta.negativePole.label}(${item.meta.negativePole.code})`,
          barX - 20,
          rowY + 6
        );

        // 右極ラベル
        ctx.textAlign = "left";
        ctx.fillStyle = !isNegWin ? profile.palette.accent : "#8C694D";
        ctx.font = `${!isNegWin ? "900" : "700"} 23px ${maruFont}`;
        ctx.fillText(
          `${item.meta.positivePole.label}(${item.meta.positivePole.code})`,
          barX + barW + 20,
          rowY + 6
        );

        // バー背景
        ctx.fillStyle = "#F3E8D2";
        ctx.beginPath();
        ctx.roundRect(barX, rowY - 11, barW, barH, 9);
        ctx.fill();

        // 中央基準線
        ctx.fillStyle = "#CBB79A";
        ctx.fillRect(barX + barW / 2 - 1.5, rowY - 15, 3, barH + 8);

        // スコア位置マーカー（-8〜+8 を barX〜barX+barW にマッピング）
        const ratio = (item.result.score + 8) / 16;
        const clampedRatio = Math.max(0.06, Math.min(0.94, ratio));
        const dotX = barX + barW * clampedRatio;

        // 中央からドットまでのハイライト塗り
        const fillStart = Math.min(barX + barW / 2, dotX);
        const fillWidth = Math.max(12, Math.abs(dotX - (barX + barW / 2)));
        ctx.fillStyle = profile.palette.accentSoft;
        ctx.beginPath();
        ctx.roundRect(fillStart, rowY - 11, fillWidth, barH, 9);
        ctx.fill();

        // ドット
        ctx.fillStyle = profile.palette.accent;
        ctx.beginPath();
        ctx.arc(dotX, rowY - 2, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // 比率サブテキスト
        ctx.textAlign = "center";
        ctx.fillStyle = "#8C694D";
        ctx.font = `700 17px ${monoFont}`;
        const scoreLabel =
          item.result.score > 0 ? `+${item.result.score}` : `${item.result.score}`;
        ctx.fillText(
          `${item.meta.negativePole.code} ${item.result.negativePercent}% / ${item.meta.positivePole.code} ${item.result.positivePercent}%  (SCORE ${scoreLabel})`,
          CANVAS_WIDTH / 2,
          rowY + 34
        );
      });

      // 7. フッター（サイト名・URL・非公式ファン企画注記：内枠 y=1294 に重ならない余白配置）
      ctx.textAlign = "center";
      ctx.fillStyle = "#191919";
      ctx.font = `900 26px ${maruFont}`;
      ctx.fillText("しょこらの部屋", CANVAS_WIDTH / 2, 1212);

      ctx.fillStyle = "#5C4533";
      ctx.font = `700 19px ${monoFont}`;
      ctx.fillText(
        "https://shokoblog.vercel.app/shokora-type  #しょこらタイプ診断",
        CANVAS_WIDTH / 2,
        1244
      );

      ctx.fillStyle = "#8C694D";
      ctx.font = `600 16px ${maruFont}`;
      ctx.fillText(
        "※＝LOVE 瀧脇笙古さん非公式ファン企画（推し活スタイル診断）",
        CANVAS_WIDTH / 2,
        1274
      );

      canvas.toBlob(
        (generatedBlob) => {
          if (cancelled || !generatedBlob) return;
          setBlob(generatedBlob);
          createdObjectUrl = URL.createObjectURL(generatedBlob);
          setPreviewUrl(createdObjectUrl);

          if (typeof navigator !== "undefined" && typeof navigator.canShare === "function") {
            try {
              const testFile = new File(
                [generatedBlob],
                `shokora-type-${profile.code}.png`,
                { type: "image/png" }
              );
              setCanNativeFileShare(navigator.canShare({ files: [testFile] }));
            } catch {
              setCanNativeFileShare(false);
            }
          }
        },
        "image/png",
        1.0
      );
    };

    renderImage();

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [evaluation, profile, axes]);

  const handleDownload = () => {
    if (!previewUrl) return;
    trackDiagnosisSaveImage(profile.code, "download");
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `shokora-type-${profile.code}-v${SHOKORA_TYPE_VERSION}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleNativeSaveSheet = async () => {
    if (!blob || typeof navigator === "undefined" || !navigator.share) return;
    try {
      const file = new File(
        [blob],
        `shokora-type-${profile.code}-v${SHOKORA_TYPE_VERSION}.png`,
        { type: "image/png" }
      );
      trackDiagnosisSaveImage(profile.code, "share_sheet");
      await navigator.share({
        files: [file],
        title: `しょこらタイプ診断｜${profile.name}`,
      });
    } catch {
      // ユーザーキャンセル時は何もしない
    }
  };

  return (
    <section className="bg-white border border-[#F0E4CE] rounded-3xl p-5 sm:p-8 shadow-2xs space-y-5">
      <div className="border-b border-[#F0E4CE] pb-3.5 space-y-1">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-[#E99A32]" />
          <h3 className="font-maru font-extrabold text-base sm:text-lg text-[#191919]">
            結果カード画像を保存（1080×1350px）
          </h3>
        </div>
        <p className="text-xs text-[#8C694D] font-sans">
          スマホ壁紙やSNS投稿にそのまま使える高解像度（4:5）カード画像です。Xへのポストとは別に端末へ保存できます。
        </p>
      </div>

      {/* 実寸1080x1350描画用隠しCanvas */}
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="hidden"
        aria-hidden="true"
      />

      {previewUrl ? (
        <div className="space-y-4">
          <div className="relative mx-auto max-w-[300px] sm:max-w-[340px] aspect-[4/5] rounded-2xl overflow-hidden border-2 border-[#F6C744] shadow-md bg-[#FFFDF7]">
            <img
              src={previewUrl}
              alt={`しょこらタイプ診断結果カード：${profile.name}（${profile.code}）`}
              className="w-full h-full object-contain"
            />
            <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 bg-[#191919]/85 text-[#F6C744] text-[10px] font-mono font-bold rounded-full">
              1080 × 1350
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="w-full sm:w-auto px-6 py-3.5 bg-[#E99A32] hover:bg-[#D97706] text-white font-maru font-extrabold text-sm rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>結果画像を保存する (PNG)</span>
            </button>

            {canNativeFileShare && (
              <button
                type="button"
                onClick={handleNativeSaveSheet}
                className="w-full sm:w-auto px-5 py-3.5 bg-[#FFF9ED] hover:bg-[#FFF4C7] text-[#5C4533] border border-[#F0E4CE] font-maru font-bold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share className="w-4 h-4 text-[#E99A32]" />
                <span>写真アプリへ保存・共有</span>
              </button>
            )}
          </div>

          <p className="text-[11px] text-[#8C694D] text-center font-sans leading-relaxed">
            ※iPhone（Safari）など一部のスマートフォンでは、上の画像を長押しして「写真に保存」を選ぶこともできます。
          </p>
        </div>
      ) : (
        <div className="py-10 text-center text-xs font-mono text-[#8C694D]">
          結果カード画像を生成しています...
        </div>
      )}
    </section>
  );
};
