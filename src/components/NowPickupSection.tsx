"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Calendar,
  Tv,
  Newspaper,
  Clock,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { INITIAL_LINK_ITEMS } from "@/data/mockData";
import {
  buildTodayDashboardData,
  formatEventDateTimeLabel,
  getDeadlineStatus,
} from "@/lib/todayEngine";
import type { TodayNormalizedItem } from "@/types/today";
import {
  trackHomeToTodayClick,
  trackTodayNewsClick,
  trackTodayScheduleClick,
} from "@/lib/todayAnalytics";

type HomePickupCard = {
  item: TodayNormalizedItem;
  kind: "today" | "up_next" | "news";
  badgeLabel: string;
  dateLabel: string;
};

function formatPublishedShort(publishedAt: string | null): string {
  if (!publishedAt) return "";
  const m = publishedAt.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return publishedAt;
  return `${m[1]}.${m[2]}.${m[3]}`;
}

export const NowPickupSection: React.FC = () => {
  // Hydration安全のためマウント後にクライアント現在時刻で同期
  const [mountedNow, setMountedNow] = useState<Date | null>(null);

  useEffect(() => {
    setMountedNow(new Date());
  }, []);

  const dashboard = useMemo(() => {
    // SSR時はビルド/配信時点の最新日付データにフォールバックし、クライアントマウント後にJST現在時刻で厳密計算
    const baseDate = mountedNow ?? new Date();
    return buildTodayDashboardData(INITIAL_LINK_ITEMS, baseDate);
  }, [mountedNow]);

  const cards = useMemo<HomePickupCard[]>(() => {
    const picked: HomePickupCard[] = [];
    const seen = new Set<string>();

    const pushUnique = (card: HomePickupCard) => {
      if (picked.length >= 3 || seen.has(card.item.id)) return;
      seen.add(card.item.id);
      picked.push(card);
    };

    // 1. 当日の確認済み予定があれば最優先表示
    for (const item of dashboard.todayEvents) {
      pushUnique({
        item,
        kind: "today",
        badgeLabel: "TODAY // 本日",
        dateLabel: formatEventDateTimeLabel(item),
      });
    }

    // 2. 次にこれからの出演・イベント（UP NEXT）を表示
    for (const item of dashboard.upNextEvents) {
      pushUnique({
        item,
        kind: "up_next",
        badgeLabel: "UP NEXT",
        dateLabel: formatEventDateTimeLabel(item),
      });
    }

    // 3. 3件に満たない場合は最新公式ニュース（LATEST NEWS）で補完
    for (const item of dashboard.latestNews) {
      pushUnique({
        item,
        kind: "news",
        badgeLabel: "LATEST NEWS",
        dateLabel: formatPublishedShort(item.publishedAt),
      });
    }

    return picked;
  }, [dashboard]);

  if (cards.length === 0) {
    return null;
  }

  const nowForDeadline = mountedNow ?? new Date(dashboard.nowIsoJst);

  return (
    <section className="space-y-4">
      {/* セクション共通ヘッダー */}
      <div className="flex flex-wrap items-end justify-between border-b-2 border-[#191919] pb-3 gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#5C4533]">
            <span className="px-2 py-0.5 bg-[#F6C744] text-[#191919] font-mono font-black text-[10px] rounded-full uppercase">
              NOW / PICK UP
            </span>
            <span suppressHydrationWarning>
              しょこらTODAY連動（{dashboard.jstDateLabel}時点）
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-wider font-mono text-[#191919]">
            NOW / PICK UP
          </h2>
        </div>

        <Link
          href="/today"
          onClick={() => trackHomeToTodayClick("home_now_header")}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#191919] hover:bg-[#5C4533] text-[#F6C744] font-mono text-xs font-extrabold transition-colors shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>しょこらTODAYですべて見る</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* PC: 3カラム横並び / スマホ: 縦並びの最新カード（TODAYデータと完全共通） */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map(({ item, kind, badgeLabel, dateLabel }) => {
          const isToday = kind === "today";
          const deadlineStatus = getDeadlineStatus(item.deadlineAt, nowForDeadline);

          return (
            <article
              key={item.id}
              className={
                isToday
                  ? "bg-[#FFF9ED] border-2 border-[#F6C744] p-4 rounded-xl space-y-2.5 shadow-2xs flex flex-col justify-between"
                  : "bg-white border border-[#F0E4CE] hover:border-[#F6C744] p-4 rounded-xl space-y-2.5 shadow-2xs flex flex-col justify-between transition-colors"
              }
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={
                      isToday
                        ? "px-2.5 py-0.5 bg-[#F6C744] text-[#191919] font-mono font-black text-[10px] rounded-full inline-flex items-center gap-1"
                        : kind === "up_next"
                          ? "px-2.5 py-0.5 bg-[#191919] text-[#F6C744] font-mono font-extrabold text-[10px] rounded-full inline-flex items-center gap-1"
                          : "px-2.5 py-0.5 bg-[#FFF4C7] text-[#5C4533] font-mono font-bold text-[10px] rounded-full inline-flex items-center gap-1 border border-[#F6C744]/40"
                    }
                  >
                    {kind === "news" ? (
                      <Newspaper className="w-3 h-3" aria-hidden="true" />
                    ) : item.category === "tv" ? (
                      <Tv className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Calendar className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{badgeLabel}</span>
                  </span>

                  <span
                    className="text-[10px] font-mono font-bold text-[#8C694D] inline-flex items-center gap-1"
                    suppressHydrationWarning
                  >
                    <Clock className="w-3 h-3 text-[#E99A32]" aria-hidden="true" />
                    <span>{dateLabel}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFF9ED] text-[#5C4533] border border-[#F0E4CE]">
                    {item.appearanceLabel}
                  </span>
                  {deadlineStatus === "open" && item.deadlineAt && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                      受付中（〜{formatPublishedShort(item.deadlineAt)}）
                    </span>
                  )}
                  {deadlineStatus === "closed" && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                      関連受付終了
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-extrabold text-[#191919] leading-snug line-clamp-2">
                  {item.title}
                </h3>

                <p className="text-xs text-[#5C4533] leading-relaxed line-clamp-3">
                  {item.summary}
                </p>
              </div>

              <div className="pt-2.5 border-t border-[#F0E4CE] flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-[#8C694D] truncate max-w-[58%]">
                  {item.venueOrMedia}
                </span>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    kind === "news"
                      ? trackTodayNewsClick(item.id, "home_now")
                      : trackTodayScheduleClick(item.id, "home_now")
                  }
                  className="font-bold text-[#191919] hover:text-[#E99A32] transition-colors inline-flex items-center gap-1 shrink-0"
                >
                  <span>公式詳細</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
