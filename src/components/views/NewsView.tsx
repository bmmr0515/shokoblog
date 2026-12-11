"use client";

import React, { useEffect, useState } from "react";
import { LinkItem } from "@/types/blog";
import { INITIAL_LINK_ITEMS } from "@/data/mockData";
import { getLinkItems } from "@/lib/store";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FashionArticleRow } from "@/components/FashionArticleRow";
import { Sidebar } from "@/components/Sidebar";
import { Newspaper } from "lucide-react";
import { sortItemsByDate } from "@/lib/date-sort";

import { AdSenseAd } from "@/components/ads/AdSenseAd";
import { RelatedHubLinks } from "@/components/RelatedHubLinks";

function filterNewsItems(all: LinkItem[]): LinkItem[] {
  const newsList = all.filter(
    (i) => i.category === "ニュース" || i.category === "公式情報" || i.category === "テレビ・ラジオ" || i.category === "メディア"
  );
  return sortItemsByDate(newsList, "desc");
}

export function NewsView() {
  const [items, setItems] = useState<LinkItem[]>(() => filterNewsItems(INITIAL_LINK_ITEMS));

  useEffect(() => {
    setItems(filterNewsItems(getLinkItems()));
  }, []);

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8 py-2">
      
      {/* 9. ヘッダー下余白 ＆ パンくず */}
      <Breadcrumbs items={[{ label: "NEWS" }]} />

      {/* 6. タイトル周辺の強弱・版面整理 */}
      <div className="border-b-2 border-[#191919] pb-4 space-y-1">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#8C694D] uppercase">
          <Newspaper className="w-4 h-4 text-[#E99A32]" />
          <span>LATEST NEWS & TOPICS</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="text-3xl sm:text-4xl font-mono font-extrabold tracking-wider text-[#191919]">
            NEWS
          </h1>
          <span className="text-xs sm:text-sm font-maru font-bold text-[#8C694D]">
            最新ニュース・トピックス
          </span>
          <span className="text-xs font-mono text-zinc-400 font-bold ml-auto sm:ml-0">
            （全{items.length}件）
          </span>
        </div>
      </div>

      {/* 1. 2. 3. 画面中央寄せ ＆ 読性ゴールデン2カラム (7:5 ➔ メイン 8:4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        
        {/* メインカラム (720px〜800px 相当) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="divide-y divide-[#F0E4CE] bg-white border border-[#F0E4CE] rounded-2xl px-6 sm:px-8 shadow-2xs">
            {items.slice(0, 6).map((item) => (
              <FashionArticleRow key={item.id} item={item} />
            ))}
          </div>

          {items.length > 6 && (
            <>
              {/* 一覧中間の広告スロット */}
              <AdSenseAd slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_NEWS} />

              <div className="divide-y divide-[#F0E4CE] bg-white border border-[#F0E4CE] rounded-2xl px-6 sm:px-8 shadow-2xs">
                {items.slice(6).map((item) => (
                  <FashionArticleRow key={item.id} item={item} />
                ))}
              </div>
            </>
          )}

          {/* ニュースから関連する活動記録・テーマまとめへ誘導 */}
          <RelatedHubLinks
            title="ニュースとあわせて見たい活動記録・まとめ"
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
