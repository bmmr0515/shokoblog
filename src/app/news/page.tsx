import type { Metadata } from "next";
import { NewsView } from "@/components/views/NewsView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = createPageMetadata({
  title: "瀧脇笙古 最新ニュース・テレビ出演情報一覧｜しょこらの部屋",
  description:
    "＝LOVE 瀧脇笙古さんの最新ニュース、テレビ・ラジオ出演情報、公演・イベント・雑誌掲載などの公式発表まとめ一覧ページです。",
  path: "/news",
});

export default function NewsPage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "NEWS（最新ニュース・出演情報）", url: toAbsoluteUrl("/news") },
  ]);

  return (
    <>
      <JsonLd data={breadcrumb} />
      <NewsView />
    </>
  );
}
