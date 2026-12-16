"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  ExternalLink,
  Newspaper,
  History,
  Sparkles,
  Tv,
  Radio,
  BookOpen,
  Music,
  Play,
  ArrowRight,
  Trophy,
  Compass,
  User,
  Film,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { TodayDashboardData, TodayNormalizedItem } from "@/types/today";
import { INITIAL_LINK_ITEMS } from "@/data/mockData";
import {
  buildTodayDashboardData,
  formatEventDateTimeLabel,
  getDeadlineStatus,
  getJstDateParts,
} from "@/lib/todayEngine";
import {
  trackTodayNewsClick,
  trackTodayPageView,
  trackTodayRelatedClick,
  trackTodayScheduleClick,
} from "@/lib/todayAnalytics";
import { Breadcrumbs } from "@/components/Breadcrumbs";

interface TodayViewProps {
  initialData: TodayDashboardData;
}

function getCategoryIcon(category: TodayNormalizedItem["category"]) {
  switch (category) {
    case "tv":
      return <Tv className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case "radio":
      return <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case "magazine":
      return <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case "live":
      return <Music className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case "youtube":
      return <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
}

function formatVerifiedDate(verifiedAt: string): string {
  if (!verifiedAt) return "確認済み";
  const m = verifiedAt.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}.${m[2]}.${m[3]}確認`;
  return verifiedAt;
}

function formatShortDate(isoOrDate: string | null): string {
  if (!isoOrDate) return "";
  const m = isoOrDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoOrDate;
  return `${m[1]}.${m[2]}.${m[3]}`;
}

function ScopeBadge({ item }: { item: TodayNormalizedItem }) {
  if (item.appearanceScope === "solo") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF4C7] text-[#5C4533] border border-[#F6C744] dark:bg-amber-900/50 dark:text-amber-100 dark:border-amber-500/60">
        {item.appearanceLabel}
      </span>
    );
  }
  if (item.appearanceScope === "group") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F5F2EB] text-[#5C4533] border border-[#E5DCC8] dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700">
        {item.appearanceLabel}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">
      {item.appearanceLabel}
    </span>
  );
}

export const TodayView: React.FC<TodayViewProps> = ({ initialData }) => {
  // SSRとクライアントの初期描画を完全一致させるため initialData を初期値にする（Hydration安全）
  const [data, setData] = useState<TodayDashboardData>(initialData);
  const [clientNow, setClientNow] = useState<Date>(
    () => new Date(initialData.nowIsoJst)
  );

  useEffect(() => {
    trackTodayPageView(initialData.jstDateKey);

    // マウント後に日本時間の日付またぎ・現在時刻を定期チェック（1分ごと）
    const syncNow = () => {
      const now = new Date();
      const jst = getJstDateParts(now);
      setClientNow(now);
      // 日付が変わった場合や予定終了時刻をまたいだ場合に再計算
      setData((prev) => {
        if (prev.jstDateKey !== jst.dateKey) {
          return buildTodayDashboardData(INITIAL_LINK_ITEMS, now);
        }
        return buildTodayDashboardData(INITIAL_LINK_ITEMS, now);
      });
    };

    const timer = window.setInterval(syncNow, 60_000);
    return () => window.clearInterval(timer);
  }, [initialData.jstDateKey]);

  const dateParts = data.jstDateKey.split("-");
  const displayYear = dateParts[0] || "";
  const displayMonth = dateParts[1] ? String(parseInt(dateParts[1], 10)) : "";
  const displayDay = dateParts[2] ? String(parseInt(dateParts[2], 10)) : "";

  return (
    <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10 space-y-10 sm:space-y-12 text-[#191919] dark:text-zinc-100 overflow-x-hidden">
      <Breadcrumbs
        items={[
          { label: "HOME", href: "/" },
          { label: "しょこらTODAY" },
        ]}
      />

      {/* ============================================================ */}
      {/* MASTHEAD（雑誌の表紙・デイリープランナー風ヘッダー） */}
      {/* ============================================================ */}
      <header className="relative rounded-2xl bg-[#FFF9ED] dark:bg-zinc-900 border-2 border-[#F6C744] p-5 sm:p-8 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#191919] text-[#F6C744] font-mono text-[11px] font-black tracking-widest uppercase">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                DAILY DASHBOARD
              </span>
              <span className="text-[11px] font-mono font-bold text-[#8C694D] dark:text-amber-300/90">
                Asia/Tokyo（日本時間）基準
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-maru font-extrabold tracking-tight text-[#191919] dark:text-white leading-tight">
              しょこらTODAY
            </h1>
            <p className="text-sm sm:text-base font-bold text-[#5C4533] dark:text-zinc-300">
              笙古ちゃんの「今」が、ここに。
            </p>
          </div>

          {/* 大きく表示する今日の日付 */}
          <div className="flex items-baseline gap-2.5 sm:text-right bg-white dark:bg-zinc-800 border border-[#F0E4CE] dark:border-zinc-700 rounded-xl px-4 py-3 shrink-0 self-start sm:self-auto">
            <div className="flex items-baseline gap-1 font-mono leading-none">
              <span className="text-3xl sm:text-4xl font-black text-[#191919] dark:text-amber-300">
                {displayMonth}/{displayDay}
              </span>
            </div>
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-mono font-bold text-[#8C694D] dark:text-zinc-400">
                {displayYear}
              </span>
              <span className="text-xs font-bold text-[#5C4533] dark:text-zinc-200 whitespace-nowrap">
                {data.jstDateLabel}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* SECTION 01：TODAY（今日の笙古ちゃん） */}
      {/* ============================================================ */}
      <section aria-labelledby="section-today" className="space-y-4">
        <div className="flex items-end justify-between border-b-2 border-[#191919] dark:border-amber-400 pb-2.5 gap-3">
          <div>
            <p className="font-mono text-[11px] font-black tracking-widest text-[#E99A32] uppercase">
              SECTION 01 // TODAY
            </p>
            <h2
              id="section-today"
              className="text-xl sm:text-2xl font-maru font-extrabold text-[#191919] dark:text-white"
            >
              今日の笙古ちゃん
            </h2>
          </div>
          <span className="text-xs font-mono font-bold text-[#5C4533] dark:text-zinc-400 shrink-0">
            {data.todayEvents.length}件
          </span>
        </div>

        {data.todayEvents.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 p-6 sm:p-8 text-center space-y-2.5">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#FFF9ED] dark:bg-zinc-800 border border-[#F6C744]/60 text-[#E99A32]">
              <Calendar className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm sm:text-base font-bold text-[#191919] dark:text-zinc-100">
              本日、確認済みの出演・イベント予定はありません
            </p>
            <p className="text-xs text-[#8C694D] dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
              公式発表で確認できた予定のみを掲載しています。直近の予定は下の「UP NEXT」、過去の同日記録は「ON THIS DAY」からチェックできます。
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.todayEvents.map((item) => {
              const deadlineStatus = getDeadlineStatus(item.deadlineAt, clientNow);
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#FFF9ED] dark:bg-zinc-900 border-2 border-[#F6C744] p-5 flex flex-col justify-between gap-4 shadow-2xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F6C744] text-[#191919] font-mono text-[10px] font-black">
                        {getCategoryIcon(item.category)}
                        <span>{item.categoryLabel}</span>
                      </span>
                      <ScopeBadge item={item} />
                    </div>

                    <h3 className="text-base sm:text-lg font-extrabold text-[#191919] dark:text-white leading-snug">
                      {item.title}
                    </h3>

                    <div className="space-y-1 text-xs font-bold text-[#5C4533] dark:text-zinc-300">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#E99A32] shrink-0" aria-hidden="true" />
                        <span className="font-mono">{formatEventDateTimeLabel(item)}</span>
                      </div>
                      <div className="text-[#8C694D] dark:text-zinc-400">
                        媒体・場所：{item.venueOrMedia}
                      </div>
                    </div>

                    {deadlineStatus === "open" && item.deadlineAt && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-900/40 px-2.5 py-1 rounded-md">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>受付期限：{formatShortDate(item.deadlineAt)}まで</span>
                      </div>
                    )}
                    {deadlineStatus === "closed" && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-md">
                        <span>※関連受付は終了しています</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#F0E4CE] dark:border-zinc-800 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-[#8C694D] dark:text-zinc-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      {formatVerifiedDate(item.verifiedAt)}
                    </span>
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackTodayScheduleClick(item.id, "today")}
                      className="inline-flex items-center gap-1 font-bold text-[#191919] dark:text-amber-300 hover:text-[#E99A32] transition-colors"
                    >
                      <span>公式出典を見る</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ============================================================ */}
      {/* SECTION 02：UP NEXT（これからの出演・イベント 最大5件） */}
      {/* ============================================================ */}
      <section aria-labelledby="section-up-next" className="space-y-4">
        <div className="flex items-end justify-between border-b-2 border-[#191919] dark:border-zinc-700 pb-2.5 gap-3">
          <div>
            <p className="font-mono text-[11px] font-black tracking-widest text-[#E99A32] uppercase">
              SECTION 02 // UP NEXT
            </p>
            <h2
              id="section-up-next"
              className="text-xl sm:text-2xl font-maru font-extrabold text-[#191919] dark:text-white"
            >
              これからの出演・イベント
            </h2>
          </div>
          <a
            href="https://equal-love.jp/schedule/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono font-bold text-[#5C4533] dark:text-amber-300 hover:text-[#E99A32] transition-colors inline-flex items-center gap-1 shrink-0"
          >
            <span>公式スケジュール</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        {data.upNextEvents.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 p-6 text-center text-sm text-[#8C694D] dark:text-zinc-400 font-bold">
            現在、開催日時が確認されている今後の予定はありません。
          </div>
        ) : (
          <div className="space-y-3">
            {data.upNextEvents.map((item) => {
              const deadlineStatus = getDeadlineStatus(item.deadlineAt, clientNow);
              return (
                <article
                  key={item.id}
                  className="rounded-xl bg-white dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 hover:border-[#F6C744] transition-colors p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-[#191919] dark:text-amber-300 bg-[#FFF4C7] dark:bg-amber-900/40 px-2.5 py-0.5 rounded-md">
                        <Clock className="w-3.5 h-3.5 text-[#E99A32]" aria-hidden="true" />
                        <span>{formatEventDateTimeLabel(item)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F8F5EE] dark:bg-zinc-800 text-[#5C4533] dark:text-zinc-300">
                        {getCategoryIcon(item.category)}
                        <span>{item.categoryLabel}</span>
                      </span>
                      <ScopeBadge item={item} />
                    </div>

                    <h3 className="text-sm sm:text-base font-extrabold text-[#191919] dark:text-white leading-snug break-words">
                      {item.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#8C694D] dark:text-zinc-400">
                      <span>媒体・場所：{item.venueOrMedia}</span>
                      <span className="font-mono">{formatVerifiedDate(item.verifiedAt)}</span>
                      {deadlineStatus === "open" && item.deadlineAt && (
                        <span className="text-amber-700 dark:text-amber-300 font-bold">
                          受付期限：{formatShortDate(item.deadlineAt)}まで
                        </span>
                      )}
                      {deadlineStatus === "closed" && (
                        <span className="text-zinc-500">関連受付終了</span>
                      )}
                    </div>
                  </div>

                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackTodayScheduleClick(item.id, "up_next")}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFF9ED] dark:bg-zinc-800 hover:bg-[#F6C744] text-[#191919] dark:text-zinc-100 hover:text-[#191919] border border-[#F0E4CE] dark:border-zinc-700 text-xs font-bold transition-colors shrink-0 min-h-[44px]"
                  >
                    <span>公式詳細</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ============================================================ */}
      {/* SECTION 03：LATEST NEWS（最新公式ニュース 最大5件） */}
      {/* ============================================================ */}
      <section aria-labelledby="section-latest-news" className="space-y-4">
        <div className="flex items-end justify-between border-b-2 border-[#191919] dark:border-zinc-700 pb-2.5 gap-3">
          <div>
            <p className="font-mono text-[11px] font-black tracking-widest text-[#E99A32] uppercase">
              SECTION 03 // LATEST NEWS
            </p>
            <h2
              id="section-latest-news"
              className="text-xl sm:text-2xl font-maru font-extrabold text-[#191919] dark:text-white"
            >
              最新公式ニュース
            </h2>
          </div>
          <Link
            href="/news"
            className="text-xs font-mono font-bold text-[#5C4533] dark:text-amber-300 hover:text-[#E99A32] transition-colors inline-flex items-center gap-1 shrink-0"
          >
            <span>NEWS一覧へ</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="divide-y divide-[#F0E4CE] dark:divide-zinc-800 rounded-2xl bg-white dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 overflow-hidden">
          {data.latestNews.map((item) => (
            <a
              key={item.id}
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackTodayNewsClick(item.id, "today_latest")}
              className="block p-4 sm:p-5 hover:bg-[#FFFDF7] dark:hover:bg-zinc-800/60 transition-colors group"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono font-bold text-[#8C694D] dark:text-zinc-400">
                      {formatShortDate(item.publishedAt)}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#FFF4C7] dark:bg-amber-900/40 text-[#5C4533] dark:text-amber-200 font-bold text-[10px]">
                      {item.categoryLabel}
                    </span>
                    <ScopeBadge item={item} />
                    <span className="text-[#8C694D] dark:text-zinc-400">
                      出典：{item.venueOrMedia}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[#191919] dark:text-zinc-100 group-hover:text-[#E99A32] transition-colors leading-snug break-words">
                    {item.title}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#8C694D] dark:text-zinc-400 group-hover:text-[#E99A32] shrink-0 self-start sm:self-center">
                  <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>元記事</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* ============================================================ */}
      {/* SECTION 04：ON THIS DAY（今日は何の日？ しょこらの記録） */}
      {/* ============================================================ */}
      <section aria-labelledby="section-on-this-day" className="space-y-4">
        <div className="flex items-end justify-between border-b-2 border-[#191919] dark:border-zinc-700 pb-2.5 gap-3">
          <div>
            <p className="font-mono text-[11px] font-black tracking-widest text-[#E99A32] uppercase">
              SECTION 04 // ON THIS DAY
            </p>
            <h2
              id="section-on-this-day"
              className="text-xl sm:text-2xl font-maru font-extrabold text-[#191919] dark:text-white"
            >
              {data.onThisDay.mode === "exact"
                ? `今日は何の日？ しょこらの記録（${data.onThisDay.targetMonthDayLabel}）`
                : `この時期の活動記録（${data.onThisDay.sectionLabel}）`}
            </h2>
          </div>
          <Link
            href="/history"
            onClick={() => trackTodayRelatedClick("/history", "on_this_day")}
            className="text-xs font-mono font-bold text-[#5C4533] dark:text-amber-300 hover:text-[#E99A32] transition-colors inline-flex items-center gap-1 shrink-0"
          >
            <span>HISTORYへ</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {data.onThisDay.mode === "nearby" && (
          <p className="text-xs font-bold text-[#8C694D] dark:text-zinc-400 bg-[#FFF9ED] dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 rounded-lg px-3.5 py-2">
            ※ {data.onThisDay.targetMonthDayLabel}と同日の確認済み記録は未登録のため、直近の同月アーカイブ記録を「この時期の活動記録」として表示しています。
          </p>
        )}

        {data.onThisDay.items.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 p-6 text-center text-sm text-[#8C694D] dark:text-zinc-400 font-bold">
            現在、該当する過去の確認済み活動記録はありません。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.onThisDay.items.map((item) => {
              const year = item.publishedAt?.slice(0, 4) || "";
              return (
                <article
                  key={item.id}
                  className="rounded-xl bg-white dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#191919] text-[#F6C744] font-mono text-[11px] font-black">
                        <History className="w-3 h-3" aria-hidden="true" />
                        <span>{formatShortDate(item.publishedAt)}</span>
                      </span>
                      {year && (
                        <Link
                          href={`/archive/${year}`}
                          onClick={() =>
                            trackTodayRelatedClick(`/archive/${year}`, "on_this_day")
                          }
                          className="text-[10px] font-mono font-bold text-[#8C694D] dark:text-zinc-400 hover:text-[#E99A32] underline"
                        >
                          {year}年アーカイブ
                        </Link>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#191919] dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    {item.summary && (
                      <p className="text-xs text-[#5C4533] dark:text-zinc-400 line-clamp-3 leading-relaxed">
                        {item.summary}
                      </p>
                    )}
                  </div>
                  <div className="pt-2 border-t border-[#F5ECD8] dark:border-zinc-800 flex items-center justify-between text-[11px]">
                    <span className="text-[#8C694D] dark:text-zinc-400 truncate max-w-[60%]">
                      出典：{item.venueOrMedia}
                    </span>
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackTodayRelatedClick(item.sourceUrl, "on_this_day")}
                      className="inline-flex items-center gap-1 font-bold text-[#5C4533] dark:text-amber-300 hover:text-[#E99A32] shrink-0"
                    >
                      <span>記録を見る</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ============================================================ */}
      {/* SECTION 05：DISCOVER SHOKORA（今日のおすすめ 1〜3件） */}
      {/* ============================================================ */}
      <section aria-labelledby="section-discover" className="space-y-4">
        <div className="flex items-end justify-between border-b-2 border-[#191919] dark:border-zinc-700 pb-2.5 gap-3">
          <div>
            <p className="font-mono text-[11px] font-black tracking-widest text-[#E99A32] uppercase">
              SECTION 05 // DISCOVER SHOKORA
            </p>
            <h2
              id="section-discover"
              className="text-xl sm:text-2xl font-maru font-extrabold text-[#191919] dark:text-white"
            >
              今日のおすすめ
            </h2>
          </div>
          <span className="text-[11px] font-mono font-bold text-[#8C694D] dark:text-zinc-400 shrink-0">
            毎日更新
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.discoverItems.map((item) => {
            const thumb = item.videoId
              ? `https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`
              : item.thumbnailUrl || "/images/logo.png";

            return (
              <a
                key={item.id}
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackTodayRelatedClick(item.sourceUrl, "discover")}
                className="group rounded-2xl bg-white dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 hover:border-[#F6C744] overflow-hidden flex flex-col justify-between transition-colors shadow-2xs"
              >
                <div>
                  <div className="relative aspect-video bg-[#FFF9ED] dark:bg-zinc-800 overflow-hidden">
                    <img
                      src={thumb}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full ${
                        thumb.includes("logo.png")
                          ? "object-contain p-6"
                          : "object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      }`}
                    />
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#191919]/85 text-[#F6C744] text-[10px] font-bold">
                      {getCategoryIcon(item.category)}
                      <span>{item.categoryLabel}</span>
                    </span>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold text-[#8C694D] dark:text-zinc-400">
                      {formatShortDate(item.publishedAt)} ・ {item.venueOrMedia}
                    </div>
                    <h3 className="text-sm font-extrabold text-[#191919] dark:text-white group-hover:text-[#E99A32] transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center justify-end text-xs font-bold text-[#5C4533] dark:text-amber-300 group-hover:text-[#E99A32]">
                  <span className="inline-flex items-center gap-1">
                    {item.videoId ? "公式動画を見る" : "記事を見る"}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* SECTION 06：MORE SHOKORA（コンパクト回遊セクション） */}
      {/* ============================================================ */}
      <section aria-labelledby="section-more" className="space-y-4">
        <div className="border-b-2 border-[#191919] dark:border-zinc-700 pb-2.5">
          <p className="font-mono text-[11px] font-black tracking-widest text-[#E99A32] uppercase">
            SECTION 06 // MORE SHOKORA
          </p>
          <h2
            id="section-more"
            className="text-xl sm:text-2xl font-maru font-extrabold text-[#191919] dark:text-white"
          >
            もっと楽しむ「しょこらの部屋」
          </h2>
        </div>

        <nav
          aria-label="関連コンテンツ"
          className="grid grid-cols-2 sm:grid-cols-3 gap-3"
        >
          {[
            {
              href: "/quiz",
              label: "しょこら検定",
              sub: "参加型クイズに挑戦",
              icon: <Trophy className="w-4 h-4 text-[#E99A32]" aria-hidden="true" />,
            },
            {
              href: "/shokora-type",
              label: "しょこらタイプ診断",
              sub: "推し活スタイル診断",
              icon: <Compass className="w-4 h-4 text-[#E99A32]" aria-hidden="true" />,
            },
            {
              href: "/history",
              label: "HISTORY",
              sub: "活動の軌跡・年表",
              icon: <History className="w-4 h-4 text-[#E99A32]" aria-hidden="true" />,
            },
            {
              href: "/youtube",
              label: "公式動画まとめ",
              sub: "MV・ライブ・企画映像",
              icon: <Film className="w-4 h-4 text-[#E99A32]" aria-hidden="true" />,
            },
            {
              href: "/profile",
              label: "プロフィール",
              sub: "基本情報・魅力まとめ",
              icon: <User className="w-4 h-4 text-[#E99A32]" aria-hidden="true" />,
            },
            {
              href: "/news",
              label: "NEWS一覧",
              sub: "最新・過去の全ニュース",
              icon: <Newspaper className="w-4 h-4 text-[#E99A32]" aria-hidden="true" />,
            },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => trackTodayRelatedClick(link.href, "more")}
              className="rounded-xl bg-white dark:bg-zinc-900 border border-[#F0E4CE] dark:border-zinc-800 hover:border-[#F6C744] hover:bg-[#FFF9ED] dark:hover:bg-zinc-800 p-3.5 sm:p-4 flex items-start gap-3 transition-colors min-h-[68px]"
            >
              <div className="mt-0.5 shrink-0">{link.icon}</div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-[#191919] dark:text-white leading-tight">
                  {link.label}
                </div>
                <div className="text-[11px] text-[#8C694D] dark:text-zinc-400 mt-0.5 leading-snug">
                  {link.sub}
                </div>
              </div>
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
};
