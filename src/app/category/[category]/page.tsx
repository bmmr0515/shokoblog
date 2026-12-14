import type { Metadata } from "next";
import { CategoryView } from "@/components/views/CategoryView";
import { CATEGORY_SEO_MAP, createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { INITIAL_LINK_ITEMS } from "@/data/mockData";
import { getThemeFilteredItems } from "@/data/themeGuides";
import type { Category } from "@/types/blog";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

interface CategoryPageProps {
  params: {
    category: string;
  };
}

export function generateStaticParams() {
  return Object.keys(CATEGORY_SEO_MAP).map((category) => ({
    category,
  }));
}

export function generateMetadata({ params }: CategoryPageProps): Metadata {
  const decodedCategory = decodeURIComponent(params.category) as Category;
  const customSeo = CATEGORY_SEO_MAP[decodedCategory];
  const itemCount = getThemeFilteredItems(INITIAL_LINK_ITEMS, decodedCategory).length;

  const title =
    customSeo?.title ??
    `しょこらの部屋｜瀧脇笙古さん ${decodedCategory}記事一覧`;
  const description =
    customSeo?.description ??
    `瀧脇笙古さんに関する「${decodedCategory}」カテゴリのニュース・メディア記事・コンテンツ一覧です。`;

  return createPageMetadata({
    title,
    description,
    path: `/category/${encodeURIComponent(decodedCategory)}`,
    // 記事が0件の存在しないカテゴリは薄いページとして noindex
    noIndex: itemCount === 0,
  });
}

export default function CategoryPage({ params }: CategoryPageProps) {
  const decodedCategory = decodeURIComponent(params.category);
  const canonicalUrl = toAbsoluteUrl(
    `/category/${encodeURIComponent(decodedCategory)}`
  );
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "ARTICLES", url: toAbsoluteUrl("/articles") },
    { name: decodedCategory, url: canonicalUrl },
  ]);

  return (
    <>
      <JsonLd data={breadcrumb} />
      <CategoryView rawCategory={params.category} />
    </>
  );
}
