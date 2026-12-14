import type { Metadata } from "next";
import { NewsView } from "@/components/views/NewsView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = createPageMetadata({
  title: "瀧脇笙古（イコラブ）最新ニュース・テレビ出演情報まとめ｜しょこらの部屋",
  description:
    "＝LOVE（イコラブ）瀧脇笙古（しょこちゃん）の最新ニュース・テレビ・ラジオ出演情報まとめ。プロ野球ニュースMCや地上波バラエティ、音楽特番、ライブ公演・雑誌掲載まで公式発表を時系列で探せます。",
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
