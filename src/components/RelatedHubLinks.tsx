"use client";

import React from "react";
import Link from "next/link";
import { Compass, ArrowRight } from "lucide-react";
import type { ThemeRelatedLink } from "@/data/themeGuides";

export const CORE_THEME_HUB_LINKS: ThemeRelatedLink[] = [
  {
    href: "/profile",
    label: "瀧脇笙古 プロフィール・愛称",
    badge: "PROFILE",
    description: "たきわきしょうこ（しょこちゃん）の基本情報・経歴・主な実績",
  },
  {
    href: "/category/%E3%83%86%E3%83%AC%E3%83%93%E3%83%BB%E3%83%A9%E3%82%B8%E3%82%AA",
    label: "テレビ・ラジオ出演まとめ",
    badge: "TV / RADIO",
    description: "プロ野球ニュースMC・アド街・ミラクル9・音楽特番の出演一覧",
  },
  {
    href: "/category/%E6%96%99%E7%90%86",
    label: "料理・グルメ活動記録まとめ",
    badge: "COOKING",
    description: "クックアイドル優勝・レシピ企画・ハンバーガー部・餃子パーティ",
  },
  {
    href: "/category/%E3%83%99%E3%82%A4%E3%82%B9%E3%82%BF%E3%83%BC%E3%82%BA",
    label: "横浜DeNAベイスターズまとめ",
    badge: "BASEBALL",
    description: "BAY☆スタ連載・始球式・副音声・ハマスタ観戦の記録",
  },
  {
    href: "/category/%E3%83%9E%E3%83%A9%E3%82%BD%E3%83%B3%E3%83%BB%E3%82%B9%E3%83%9D%E3%83%BC%E3%83%84",
    label: "マラソン・スポーツ記録",
    badge: "SPORTS",
    description: "東京マラソン サブ4達成・SASUKE・ミニマラソンの軌跡",
  },
  {
    href: "/history",
    label: "HISTORY（2017〜現在 年表）",
    badge: "HISTORY",
    description: "加入から東京ドーム・紅白決定までを10チャプターで辿る",
  },
];

interface RelatedHubLinksProps {
  title?: string;
  subtitle?: string;
  links?: ThemeRelatedLink[];
  excludeHref?: string;
}

/**
 * サイト内回遊導線コンポーネント（既存クリーム×黄色デザイン統一・広告なし）
 */
export const RelatedHubLinks: React.FC<RelatedHubLinksProps> = ({
  title = "テーマ別の活動記録・まとめを見る",
  subtitle = "RELATED GUIDES & ARCHIVES",
  links = CORE_THEME_HUB_LINKS,
  excludeHref,
}) => {
  const visibleLinks = excludeHref
    ? links.filter((l) => l.href !== excludeHref)
    : links;

  if (visibleLinks.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="bg-[#FFF9ED] border border-[#F0E4CE] rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs"
    >
      <div className="border-b border-[#F0E4CE] pb-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#E99A32] uppercase tracking-wider">
          <Compass className="w-3.5 h-3.5" />
          <span>{subtitle}</span>
        </div>
        <h2 className="font-maru font-extrabold text-base sm:text-lg text-[#191919]">
          {title}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {visibleLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="group bg-white hover:bg-[#FFFDF7] border border-[#F0E4CE] hover:border-[#F6C744] rounded-xl p-3.5 transition-colors flex flex-col justify-between gap-2 shadow-2xs"
          >
            <div className="space-y-1">
              <span className="inline-block px-2 py-0.5 bg-[#FFF4C7] text-[#5C4533] font-mono font-bold text-[10px] rounded-full border border-[#F6C744]/40">
                {link.badge}
              </span>
              <div className="font-maru font-extrabold text-xs sm:text-sm text-[#191919] group-hover:text-[#E99A32] transition-colors flex items-center justify-between gap-2">
                <span>{link.label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8C694D] group-hover:text-[#E99A32] shrink-0" />
              </div>
            </div>
            <p className="text-[11px] text-[#5C4533] font-sans font-medium leading-relaxed">
              {link.description}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
};
