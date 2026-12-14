"use client";

import React from "react";
import type { ShokoraTypeIconKind } from "@/types/shokoraType";

interface ShokoraTypeIconProps {
  kind: ShokoraTypeIconKind;
  accentColor: string;
  softColor: string;
  size?: number;
  className?: string;
}

/**
 * 8タイプ固有のオリジナルベクターアイコン
 * 黄色・クリーム基調の「しょこらの部屋」ブランドに統一（推し活モチーフのみ使用）
 */
export const ShokoraTypeIcon: React.FC<ShokoraTypeIconProps> = ({
  kind,
  accentColor,
  softColor,
  size = 72,
  className = "",
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* 共通ベースメダリオン */}
      <circle cx="48" cy="48" r="44" fill="#FFFFFF" stroke={softColor} strokeWidth="2.5" />
      <circle cx="48" cy="48" r="37" fill="#FFFDF7" stroke={accentColor} strokeWidth="1.2" strokeDasharray="3 3" opacity="0.55" />

      {kind === "ambassador" && (
        /* FPS: 発信のスターフラッグ＆光彩 */
        <g stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M31 68V28" />
          <path d="M31 29L64 38L31 49Z" fill={softColor} fillOpacity="0.45" />
          <path d="M58 22L60 27L65 29L60 31L58 36L56 31L51 29L56 27L58 22Z" fill={softColor} strokeWidth="1.8" />
          <path d="M25 68H37" />
        </g>
      )}

      {kind === "navigator" && (
        /* FPM: 精密コンパス（羅針盤） */
        <g stroke={accentColor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="48" r="21" fill={softColor} fillOpacity="0.18" />
          <path d="M48 27V32M48 64V69M27 48H32M64 48H69" />
          <polygon points="48,33 53,48 48,63 43,48" fill="#FFFFFF" />
          <polygon points="48,33 53,48 48,48 43,48" fill={softColor} />
          <circle cx="48" cy="48" r="3" fill={accentColor} />
        </g>
      )}

      {kind === "moodmaker" && (
        /* FIS: 太陽の光波とリズム */
        <g stroke={accentColor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="48" r="13" fill={softColor} fillOpacity="0.55" />
          <path d="M48 23V29M48 67V73M23 48H29M67 48H73" />
          <path d="M30.5 30.5L35 35M61 61L65.5 65.5M65.5 30.5L61 35M35 61L30.5 65.5" />
          <path d="M44 51V43L53 41V49" strokeWidth="2.2" />
          <circle cx="42.5" cy="51.5" r="2" fill={accentColor} />
          <circle cx="51.5" cy="49.5" r="2" fill={accentColor} />
        </g>
      )}

      {kind === "hunter" && (
        /* FIM: プリズムスター＆きらめき */
        <g stroke={accentColor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M48 22L54.5 41.5L74 48L54.5 54.5L48 74L41.5 54.5L22 48L41.5 41.5L48 22Z"
            fill={softColor}
            fillOpacity="0.45"
          />
          <circle cx="48" cy="48" r="5" fill="#FFFFFF" />
          <path d="M67 26L68.5 30L72.5 31.5L68.5 33L67 37L65.5 33L61.5 31.5L65.5 30L67 26Z" fill={accentColor} strokeWidth="1.4" />
        </g>
      )}

      {kind === "chronicler" && (
        /* DPS: 年表タイムライン＆羽ペン */
        <g stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="27" y="27" width="32" height="42" rx="4" fill={softColor} fillOpacity="0.22" />
          <path d="M35 37H51M35 46H49M35 55H46" />
          <path d="M51 64L68 41C69.5 39 69.5 36.5 67.5 35C65.5 33.5 63 34 61.5 36L46 57L45 66L51 64Z" fill={softColor} fillOpacity="0.7" />
        </g>
      )}

      {kind === "researcher" && (
        /* DPM: アーカイブ・ルーペ＆星 */
        <g stroke={accentColor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="44" cy="44" r="17" fill={softColor} fillOpacity="0.25" />
          <path d="M56.5 56.5L69 69" strokeWidth="4" />
          <path d="M44 35L46.5 41.5L53 44L46.5 46.5L44 53L41.5 46.5L35 44L41.5 41.5L44 35Z" fill="#FFFFFF" strokeWidth="1.8" />
        </g>
      )}

      {kind === "storyteller" && (
        /* DIS: 開いた本から広がる光 */
        <g stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M48 39C42 35 32 35 25 38V64C32 61 42 61 48 65C54 61 64 61 71 64V38C64 35 54 35 48 39Z" fill={softColor} fillOpacity="0.3" />
          <path d="M48 39V65" />
          <path d="M48 23V30M37 26L40 31M59 26L56 31" strokeWidth="2.2" />
        </g>
      )}

      {kind === "keeper" && (
        /* DIM: 大切な記憶のリボンしおり＆星 */
        <g stroke={accentColor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M33 25H63V71L48 61L33 71V25Z" fill={softColor} fillOpacity="0.35" />
          <path d="M48 35L51 42L58 44.5L51 47L48 54L45 47L38 44.5L45 42L48 35Z" fill="#FFFFFF" strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
};
