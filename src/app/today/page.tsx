import React from "react";
import type { Metadata } from "next";
import { INITIAL_LINK_ITEMS } from "@/data/mockData";
import { buildTodayDashboardData } from "@/lib/todayEngine";
import { TodayView } from "@/components/views/TodayView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

// 日本時間の日付・予定状態に合わせて常に最新の確認済み情報をSSR生成する（Vercel Hobby無料枠対応）
export const dynamic = "force-dynamic";

const TODAY_CANONICAL_URL = toAbsoluteUrl("/today");

export const metadata: Metadata = createPageMetadata({
  title: "しょこらTODAY｜瀧脇笙古の今日の出演・最新情報｜しょこらの部屋",
  description:
    "笙古ちゃんの「今」が、ここに。＝LOVE 瀧脇笙古さんの今日の出演・イベント予定、これからの公式スケジュール、最新公式ニュース、過去の同日活動記録、今日のおすすめを毎日お届けするデイリー情報ダッシュボードです。",
  path: "/today",
});

export default function TodayPage() {
  const initialData = buildTodayDashboardData(INITIAL_LINK_ITEMS, new Date());

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "しょこらTODAY", url: TODAY_CANONICAL_URL },
  ]);

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "しょこらTODAY｜瀧脇笙古の今日の出演・最新情報",
    description:
      "＝LOVE 瀧脇笙古さんの今日の出演・イベント予定、これからの公式スケジュール、最新ニュース、過去の同日記録をまとめたページです。",
    url: TODAY_CANONICAL_URL,
    inLanguage: "ja",
    isPartOf: {
      "@type": "WebSite",
      name: "しょこらの部屋",
      url: toAbsoluteUrl("/"),
    },
  };

  return (
    <>
      <JsonLd data={breadcrumb} />
      <JsonLd data={webPageJsonLd} />
      <TodayView initialData={initialData} />
    </>
  );
}
