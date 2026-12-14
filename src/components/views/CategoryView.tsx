"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LinkItem, Category } from "@/types/blog";
import { INITIAL_LINK_ITEMS } from "@/data/mockData";
import { getLinkItems } from "@/lib/store";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Sidebar } from "@/components/Sidebar";
import { FashionArticleRow } from "@/components/FashionArticleRow";
import { RelatedHubLinks } from "@/components/RelatedHubLinks";
import {
  THEME_GUIDES,
  getThemeFilteredItems,
  getRelatedCrossCategoryItems,
} from "@/data/themeGuides";
import { Folder, Sparkles, BookOpen, ExternalLink } from "lucide-react";

interface CategoryViewProps {
  rawCategory: string;
}

export function CategoryView({ rawCategory }: CategoryViewProps) {
  const category = decodeURIComponent(rawCategory) as Category;
  const [items, setItems] = useState<LinkItem[]>(INITIAL_LINK_ITEMS);
  const [mediaFilter, setMediaFilter] = useState<"all" | "articles" | "videos">("all");

  useEffect(() => {
    setItems(getLinkItems());
  }, []);

  const guide = THEME_GUIDES[category];
  const categoryItems = getThemeFilteredItems(items, category);
  const videoItems = categoryItems.filter(
    (i) => i.contentType === "youtube" || Boolean(i.youtubeURL)
  );
  const articleOnlyItems = categoryItems.filter(
    (i) => i.contentType !== "youtube" && !i.youtubeURL
  );
  const hasMixedMedia = videoItems.length > 0 && articleOnlyItems.length > 0;
  const displayedItems =
    mediaFilter === "videos"
      ? videoItems
      : mediaFilter === "articles"
      ? articleOnlyItems
      : categoryItems;

  const currentIds = new Set(categoryItems.map((i) => i.id));
  const relatedCrossItems = getRelatedCrossCategoryItems(
    items,
    category,
    currentIds,
    4
  );

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8 py-2">
      <Breadcrumbs
        items={[
          { label: "ARTICLES", href: "/articles" },
          { label: category },
        ]}
      />

      {/* ヘッダー */}
      <div className="border-b-2 border-[#191919] pb-4 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#8C694D] uppercase">
          <Folder className="w-4 h-4 text-[#E99A32]" />
          <span>{guide?.subtitle ?? "CATEGORY ARCHIVE"}</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="text-2xl sm:text-3xl font-maru font-extrabold tracking-tight text-[#191919]">
            {guide?.headline ?? `「${category}」の記事・アーカイブ`}
          </h1>
          <span className="text-xs font-mono text-zinc-500 font-bold">
            （全{categoryItems.length}件）
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* 独自まとめ解説・ハイライト（3大テーマページのみ表示） */}
          {guide && (
            <section className="bg-white border border-[#F0E4CE] rounded-2xl p-5 sm:p-7 space-y-5 shadow-2xs">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#FFF4C7] text-[#5C4533] font-mono font-bold text-[10px] rounded-full border border-[#F6C744]/40">
                  <Sparkles className="w-3 h-3 text-[#E99A32]" />
                  <span>まとめ・概要（一次情報に基づく整理）</span>
                </div>
                <p className="text-xs sm:text-sm text-[#5C4533] font-sans font-bold leading-relaxed">
                  {guide.lead}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {guide.highlights.map((hl) => (
                  <div
                    key={hl.title}
                    className="p-4 bg-[#FFF9ED] border border-[#F0E4CE] rounded-xl space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2 py-0.5 bg-[#F6C744] text-[#191919] font-mono font-extrabold text-[10px] rounded-full">
                        {hl.badge}
                      </span>
                      <span className="text-[10px] font-mono text-[#8C694D]">
                        出典: {hl.sourceLabel}
                      </span>
                    </div>
                    <h2 className="font-maru font-extrabold text-sm sm:text-base text-[#191919]">
                      {hl.title}
                    </h2>
                    <p className="text-xs text-[#5C4533] font-sans font-medium leading-relaxed">
                      {hl.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 確認済み記事・記録アーカイブ一覧 */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-maru font-extrabold text-base sm:text-lg text-[#191919] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#E99A32]" />
                <span>{category}の記録・記事一覧（新しい順）</span>
              </h2>
              <span className="text-xs font-mono text-[#8C694D] font-bold">
                {displayedItems.length}件表示 / 全{categoryItems.length}件
              </span>
            </div>

            {hasMixedMedia && (
              <div
                role="tablist"
                aria-label="コンテンツ種別で絞り込む"
                className="flex flex-wrap items-center gap-2 text-xs font-sans font-bold"
              >
                {[
                  { key: "all" as const, label: `すべて (${categoryItems.length})` },
                  { key: "articles" as const, label: `記事・公式記録 (${articleOnlyItems.length})` },
                  { key: "videos" as const, label: `公式YouTube動画 (${videoItems.length})` },
                ].map((tab) => {
                  const active = mediaFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMediaFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#191919] text-[#F6C744] border-[#191919]"
                          : "bg-white text-[#5C4533] border-[#F0E4CE] hover:bg-[#FFF9ED] hover:border-[#F6C744]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            {displayedItems.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-[#F0E4CE] text-[#8C694D] text-xs font-bold">
                このカテゴリーの登録リンク・記事はまだありません。
              </div>
            ) : (
              <div className="divide-y divide-[#F0E4CE] bg-white border border-[#F0E4CE] rounded-2xl px-5 sm:px-8 shadow-2xs">
                {displayedItems.map((item) => (
                  <FashionArticleRow key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>

          {/* 内容の関連性に基づく別カテゴリの関連記事 */}
          {relatedCrossItems.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-maru font-extrabold text-base sm:text-lg text-[#191919]">
                  あわせて読みたい関連記事
                </h2>
                <Link
                  href="/articles"
                  className="text-xs font-mono font-bold text-[#5C4533] hover:text-[#E99A32] inline-flex items-center gap-1"
                >
                  <span>すべて見る →</span>
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {relatedCrossItems.map((rel) => (
                  <a
                    key={rel.id}
                    href={rel.sourceURL || "/articles"}
                    target={rel.sourceURL ? "_blank" : undefined}
                    rel={rel.sourceURL ? "noopener noreferrer" : undefined}
                    className="group bg-white border border-[#F0E4CE] hover:border-[#F6C744] rounded-xl p-4 space-y-2 transition-colors shadow-2xs flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono text-[#8C694D]">
                        <span className="px-2 py-0.5 bg-[#FFF9ED] border border-[#F0E4CE] rounded-full font-bold text-[#5C4533]">
                          {rel.category}
                        </span>
                        <span>{rel.publishedDate}</span>
                      </div>
                      <h3 className="font-maru font-bold text-xs sm:text-sm text-[#191919] group-hover:text-[#E99A32] leading-snug line-clamp-2">
                        {rel.title}
                      </h3>
                    </div>
                    <div className="text-[10px] font-mono text-[#8C694D] flex items-center justify-between pt-1 border-t border-[#F0E4CE]/70">
                      <span className="truncate">{rel.sourceName}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-[#E99A32]" />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* サイト内回遊導線 */}
          <RelatedHubLinks
            title="関連テーマ・プロフィール・年表へ"
            links={guide?.relatedLinks}
            excludeHref={`/category/${encodeURIComponent(category)}`}
          />
        </div>

        <div className="lg:col-span-4 sticky top-24">
          <Sidebar />
        </div>
      </div>
    </div>
  );
}
