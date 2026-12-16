import { MetadataRoute } from "next";
import { CATEGORY_SEO_MAP, getBaseUrl } from "@/lib/site";
import { INITIAL_LINK_ITEMS, INITIAL_YEARS } from "@/data/mockData";
import { getThemeFilteredItems } from "@/data/themeGuides";
import type { Category, LinkItem } from "@/types/blog";

function getLatestDateFromItems(
  items: LinkItem[],
  fallbackIsoDate: string
): Date {
  let latest = "";
  for (const item of items) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(item.publishedDate)) {
      if (item.publishedDate > latest) {
        latest = item.publishedDate;
      }
    }
  }
  return new Date(`${latest || fallbackIsoDate}T00:00:00+09:00`);
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();

  const newsItems = INITIAL_LINK_ITEMS.filter(
    (i) =>
      i.category === "ニュース" ||
      i.category === "公式情報" ||
      i.category === "テレビ・ラジオ" ||
      i.category === "メディア"
  );
  const articleItems = INITIAL_LINK_ITEMS.filter(
    (i) => i.contentType !== "youtube" && !i.youtubeURL && i.category !== "YouTube"
  );
  const youtubeItems = INITIAL_LINK_ITEMS.filter(
    (i) =>
      i.contentType === "youtube" ||
      Boolean(i.youtubeURL) ||
      i.category === "YouTube" ||
      i.category === "ライブ映像"
  );

  const latestAllDate = getLatestDateFromItems(INITIAL_LINK_ITEMS, "2026-12-11");
  const latestNewsDate = getLatestDateFromItems(newsItems, "2026-12-11");
  const latestArticlesDate = getLatestDateFromItems(articleItems, "2026-12-11");
  const latestYoutubeDate = getLatestDateFromItems(youtubeItems, "2026-10-14");

  // 1. 主要コンテンツハブページ（実更新日ベース）
  const coreEntries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: latestAllDate,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/today`,
      lastModified: latestAllDate,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/news`,
      lastModified: latestNewsDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/articles`,
      lastModified: latestArticlesDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/profile`,
      lastModified: new Date("2026-12-14T00:00:00+09:00"),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/history`,
      lastModified: new Date("2026-11-16T00:00:00+09:00"),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/quiz`,
      lastModified: new Date("2026-11-26T00:00:00+09:00"),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/shokora-type`,
      lastModified: new Date("2026-12-14T00:00:00+09:00"),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/youtube`,
      lastModified: latestYoutubeDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  // 2. 検索需要テーマに合致し、十分な確認済み記事がある主要カテゴリページ
  const categoryEntries: MetadataRoute.Sitemap = Object.entries(CATEGORY_SEO_MAP)
    .filter(([, meta]) => meta.sitemapIncluded)
    .map(([categoryName]) => {
      const catItems = getThemeFilteredItems(
        INITIAL_LINK_ITEMS,
        categoryName as Category
      );
      if (catItems.length === 0) return null;
      return {
        url: `${baseUrl}/category/${encodeURIComponent(categoryName)}`,
        lastModified: getLatestDateFromItems(catItems, "2026-11-01"),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      };
    })
    .filter((e): e is NonNullable<typeof e> => e !== null);

  // 3. 年別アーカイブページ（実記事が存在する年のみ・その年の実最新日を使用）
  const currentYear = new Date().getFullYear();
  const archiveEntries: MetadataRoute.Sitemap = INITIAL_YEARS.map((year) => {
    const yearItems = INITIAL_LINK_ITEMS.filter((i) => i.year === year);
    if (yearItems.length === 0) return null;
    return {
      url: `${baseUrl}/archive/${year}`,
      lastModified: getLatestDateFromItems(yearItems, `${year}-12-31`),
      changeFrequency:
        year >= currentYear ? ("weekly" as const) : ("yearly" as const),
      priority: year >= currentYear ? 0.7 : 0.6,
    };
  }).filter((e): e is NonNullable<typeof e> => e !== null);

  // 4. サイト信頼性・運営情報ページ（固定の最終更新日）
  const staticInfoDate = new Date("2026-10-31T00:00:00+09:00");
  const infoEntries: MetadataRoute.Sitemap = [
    "/about",
    "/contact",
    "/privacy",
    "/policy",
    "/disclaimer",
    "/operator",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: staticInfoDate,
    changeFrequency: "yearly" as const,
    priority: 0.4,
  }));

  return [
    ...coreEntries,
    ...categoryEntries,
    ...archiveEntries,
    ...infoEntries,
  ];
}
