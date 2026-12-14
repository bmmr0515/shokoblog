"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LinkItem } from "@/types/blog";
import { INITIAL_LINK_ITEMS } from "@/data/mockData";
import { getLinkItems } from "@/lib/store";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FashionArticleRow } from "@/components/FashionArticleRow";
import { Sidebar } from "@/components/Sidebar";
import { Newspaper, Tv, ExternalLink, ArrowRight } from "lucide-react";
import { sortItemsByDate } from "@/lib/date-sort";

import { AdSenseAd } from "@/components/ads/AdSenseAd";
import { RelatedHubLinks } from "@/components/RelatedHubLinks";

type NewsFilter = "all" | "tv" | "official" | "media";

function filterNewsItems(all: LinkItem[]): LinkItem[] {
  const newsList = all.filter(
    (i) => i.category === "ニュース" || i.category === "公式情報" || i.category === "テレビ・ラジオ" || i.category === "メディア"
  );
  return sortItemsByDate(newsList, "desc");
}

export function NewsView() {
  const [items, setItems] = useState<LinkItem[]>(() => filterNewsItems(INITIAL_LINK_ITEMS));
  const [activeFilter, setActiveFilter] = useState<NewsFilter>("all");

  useEffect(() => {
    setItems(filterNewsItems(getLinkItems()));
  }, []);

  const tvItems = items.filter((i) => i.category === "テレビ・ラジオ");
  const officialItems = items.filter((i) => i.category === "公式情報");
  const mediaItems = items.filter(
    (i) => i.category === "ニュース" || i.category === "メディア"
  );

  const filteredItems =
    activeFilter === "tv"
      ? tvItems
      : activeFilter === "official"
      ? officialItems
      : activeFilter === "media"
      ? mediaItems
      : items;

  const latestTvPickups = tvItems.slice(0, 3);

  const filterTabs: { key: NewsFilter; label: string; count: number }[] = [
    { key: "all", label: "すべて", count: items.length },
    { key: "tv", label: "テレビ・ラジオ出演", count: tvItems.length },
    { key: "official", label: "公式情報・公演", count: officialItems.length },
    { key: "media", label: "ニュース・雑誌掲載", count: mediaItems.length },
  ];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8 py-2">
      
      {/* 9. ヘッダー下余白 ＆ パンくず */}
      <Breadcrumbs items={[{ label: "NEWS" }]} />

      {/* 6. タイトル周辺の強弱・版面整理 */}
      <div className="border-b-2 border-[#191919] pb-4 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#8C694D] uppercase">
          <Newspaper className="w-4 h-4 text-[#E99A32]" />
          <span>LATEST NEWS & TV APPEARANCES</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="text-3xl sm:text-4xl font-mono font-extrabold tracking-wider text-[#191919]">
            NEWS
          </h1>
          <span className="text-xs sm:text-sm font-maru font-bold text-[#8C694D]">
            瀧脇笙古 最新ニュース・テレビ出演情報
          </span>
          <span className="text-xs font-mono text-zinc-400 font-bold ml-auto sm:ml-0">
            （全{items.length}件）
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#5C4533] font-sans font-bold leading-relaxed max-w-[820px]">
          ＝LOVE（イコラブ）瀧脇笙古（しょこちゃん）の最新テレビ・ラジオ出演情報、ライブ公演・公式グッズ、雑誌掲載などの公式発表を新しい順にまとめています。下のタブから出演情報だけを絞り込んで探すこともできます。
        </p>
      </div>

      {/* 1. 2. 3. 画面中央寄せ ＆ 読性ゴールデン2カラム (7:5 ➔ メイン 8:4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        
        {/* メインカラム (720px〜800px 相当) */}
        <div className="lg:col-span-8 space-y-5">
          {/* 直近のテレビ・ラジオ出演ピックアップ（自動更新連動） */}
          {latestTvPickups.length > 0 && (
            <section
              aria-label="直近のテレビ・ラジオ出演情報"
              className="bg-[#FFF9ED] border border-[#F6C744]/70 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E4CE] pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-[#F6C744] text-[#191919] font-mono font-extrabold text-[10px] rounded-full inline-flex items-center gap-1">
                    <Tv className="w-3 h-3" />
                    <span>TV / RADIO</span>
                  </span>
                  <h2 className="font-maru font-extrabold text-sm sm:text-base text-[#191919]">
                    直近のテレビ・ラジオ出演情報
                  </h2>
                </div>
                <Link
                  href="/category/%E3%83%86%E3%83%AC%E3%83%93%E3%83%BB%E3%83%A9%E3%82%B8%E3%82%AA"
                  className="text-[11px] font-mono font-bold text-[#5C4533] hover:text-[#E99A32] inline-flex items-center gap-1"
                >
                  <span>出演まとめ一覧</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {latestTvPickups.map((tv) => {
                  const href = tv.youtubeURL || tv.sourceURL || "#";
                  const hasLink = href.startsWith("http://") || href.startsWith("https://");
                  return (
                    <a
                      key={tv.id}
                      href={hasLink ? href : "/category/%E3%83%86%E3%83%AC%E3%83%93%E3%83%BB%E3%83%A9%E3%82%B8%E3%82%AA"}
                      target={hasLink ? "_blank" : undefined}
                      rel={hasLink ? "noopener noreferrer" : undefined}
                      className="group bg-white hover:bg-[#FFFDF7] border border-[#F0E4CE] hover:border-[#F6C744] rounded-xl p-3 flex flex-col justify-between gap-2 transition-colors shadow-2xs"
                    >
                      <div className="space-y-1">
                        <div className="text-[10px] font-mono font-bold text-[#8C694D]">
                          {tv.publishedDate.replace(/-/g, ".")}
                        </div>
                        <div className="font-sans font-bold text-xs text-[#191919] group-hover:text-[#E99A32] leading-snug line-clamp-3">
                          {tv.title}
                        </div>
                      </div>
                      <div className="text-[10px] font-mono font-bold text-[#8C694D] flex items-center justify-between pt-1 border-t border-[#F0E4CE]/60">
                        <span className="truncate">{tv.sourceName}</span>
                        {hasLink && <ExternalLink className="w-3 h-3 shrink-0 text-[#E99A32]" />}
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          )}

          {/* 種別絞り込みタブ */}
          <div
            role="tablist"
            aria-label="ニュースの種類で絞り込む"
            className="flex flex-wrap items-center gap-2 text-xs font-sans font-bold"
          >
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#191919] text-[#F6C744] border-[#191919]"
                      : "bg-white text-[#5C4533] border-[#F0E4CE] hover:bg-[#FFF9ED] hover:border-[#F6C744]"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-[#F0E4CE] bg-white border border-[#F0E4CE] rounded-2xl px-6 sm:px-8 shadow-2xs">
            {filteredItems.slice(0, 6).map((item) => (
              <FashionArticleRow key={item.id} item={item} />
            ))}
          </div>

          {filteredItems.length > 6 && (
            <>
              {/* 一覧中間の広告スロット */}
              <AdSenseAd slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_NEWS} />

              <div className="divide-y divide-[#F0E4CE] bg-white border border-[#F0E4CE] rounded-2xl px-6 sm:px-8 shadow-2xs">
                {filteredItems.slice(6).map((item) => (
                  <FashionArticleRow key={item.id} item={item} />
                ))}
              </div>
            </>
          )}

          {/* ニュースから関連する活動記録・テーマまとめへ誘導 */}
          <RelatedHubLinks
            title="ニュースとあわせて見たいプロフィール・活動記録"
            subtitle="EXPLORE MORE ARCHIVES"
          />

          {/* 一覧末尾の広告スロット */}
          <AdSenseAd slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_NEWS} />
        </div>

        {/* サイドバー (280px〜340px 相当) */}
        <div className="lg:col-span-4 sticky top-24">
          <Sidebar />
        </div>

      </div>
    </div>
  );
}
