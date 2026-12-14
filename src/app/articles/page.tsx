import type { Metadata } from "next";
import { ArticlesView } from "@/components/views/ArticlesView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = createPageMetadata({
  title: "瀧脇笙古（イコラブ）関連記事・インタビュー一覧｜しょこらの部屋",
  description:
    "＝LOVE（イコラブ）瀧脇笙古（しょこちゃん）に関する雑誌・Webインタビュー、メディア記事、ベイスターズ・マラソン・料理などの活動記録アーカイブをまとめて探せます。",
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
