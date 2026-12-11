import type { Metadata } from "next";
import { ArticlesView } from "@/components/views/ArticlesView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = createPageMetadata({
  title: "瀧脇笙古 関連記事・インタビュー一覧｜しょこらの部屋",
  description:
    "＝LOVE 瀧脇笙古さんに関するインタビュー、メディア記事、横浜DeNAベイスターズ・マラソン・料理などの過去記事アーカイブ一覧です。",
  path: "/articles",
});

export default function ArticlesPage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "ARTICLES（関連記事・インタビュー）", url: toAbsoluteUrl("/articles") },
  ]);

  return (
    <>
      <JsonLd data={breadcrumb} />
      <ArticlesView />
    </>
  );
}
