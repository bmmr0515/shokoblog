import { Metadata } from "next";
import { HistoryView } from "@/components/views/HistoryView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = createPageMetadata({
  title: "瀧脇笙古の活動年表・HISTORY｜2017年からの歩み｜しょこらの部屋",
  description:
    "＝LOVE（イコラブ）瀧脇笙古（たきわきしょうこ／しょこちゃん）の2017年加入から現在までの活動年表ドキュメンタリー。ダンス未経験からの成長、クックアイドル優勝、東京マラソンサブ4、センター楽曲までを映像とともに振り返ります。",
  path: "/history",
});

export default function HistoryPage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "HISTORY", url: toAbsoluteUrl("/history") },
  ]);

  return (
    <>
      <JsonLd data={breadcrumb} />
      <HistoryView />
    </>
  );
}
