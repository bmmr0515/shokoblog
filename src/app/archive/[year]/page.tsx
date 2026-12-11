import type { Metadata } from "next";
import { ArchiveView } from "@/components/views/ArchiveView";
import { INITIAL_LINK_ITEMS, INITIAL_YEARS } from "@/data/mockData";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

interface ArchivePageProps {
  params: {
    year: string;
  };
}

export function generateStaticParams() {
  return INITIAL_YEARS.map((year) => ({
    year: String(year),
  }));
}

export function generateMetadata({ params }: ArchivePageProps): Metadata {
  const yearNum = parseInt(params.year, 10);
  const isValidYear = Number.isInteger(yearNum) && yearNum >= 2017 && yearNum <= 2035;
  const yearItems = isValidYear
    ? INITIAL_LINK_ITEMS.filter((i) => i.year === yearNum)
    : [];

  return createPageMetadata({
    title: isValidYear
      ? `${yearNum}年の瀧脇笙古 ニュース・活動記録一覧｜しょこらの部屋`
      : "年別アーカイブ｜しょこらの部屋",
    description: isValidYear
      ? `${yearNum}年における＝LOVE 瀧脇笙古さんのニュース、出演情報、インタビュー、活動記録（全${yearItems.length}件）を時系列でまとめたアーカイブ一覧です。`
      : "＝LOVE 瀧脇笙古さんの年別アーカイブ一覧です。",
    path: `/archive/${params.year}`,
    noIndex: !isValidYear || yearItems.length === 0,
  });
}

export default function YearlyArchivePage({ params }: ArchivePageProps) {
  const yearNum = parseInt(params.year, 10);
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "ARTICLES", url: toAbsoluteUrl("/articles") },
    {
      name: `${yearNum}年 アーカイブ`,
      url: toAbsoluteUrl(`/archive/${params.year}`),
    },
  ]);

  return (
    <>
      <JsonLd data={breadcrumb} />
      <ArchiveView yearNum={Number.isNaN(yearNum) ? 2026 : yearNum} />
    </>
  );
}
