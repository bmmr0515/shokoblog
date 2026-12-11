import type { Metadata } from "next";

export const PRODUCTION_SITE_URL = "https://shokoblog.vercel.app";

/**
 * サイトの正規ベースURLを返す。
 * Vercel のデプロイ固有URL (VERCEL_URL) は一時URLであり、
 * sitemap / robots / canonical / OGP に混入するとSEO上の重複・不一致を招くため使用しない。
 */
export function getBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && configured.startsWith("http")) {
    return configured.replace(/\/$/, "");
  }
  return PRODUCTION_SITE_URL;
}

export const SITE_NAME = "しょこらの部屋";
export const DEFAULT_TITLE = "しょこらの部屋｜瀧脇笙古さん非公式ファンサイト";
export const DEFAULT_DESCRIPTION =
  "＝LOVE（イコールラブ）瀧脇笙古さんの最新ニュース、テレビ・ラジオ出演情報、プロフィール、横浜DeNAベイスターズ・マラソン活動記録、公式動画、しょこら検定をまとめた非公式ファンサイトです。";
export const OGP_IMAGE_PATH = "/images/logo.png";

export function toAbsoluteUrl(path: string): string {
  const base = getBaseUrl();
  if (!path || path === "/") return `${base}/`;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

export interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  ogImage?: {
    url: string;
    width?: number;
    height?: number;
    alt?: string;
  };
}

export function createPageMetadata({
  title,
  description,
  path,
  noIndex = false,
  ogImage,
}: PageMetadataOptions): Metadata {
  const canonicalUrl = toAbsoluteUrl(path);
  const imageUrl = ogImage?.url ?? toAbsoluteUrl(OGP_IMAGE_PATH);
  const imageWidth = ogImage?.width ?? 1200;
  const imageHeight = ogImage?.height ?? 800;
  const imageAlt = ogImage?.alt ?? title;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      locale: "ja_JP",
      type: "website",
      images: [
        {
          url: imageUrl,
          width: imageWidth,
          height: imageHeight,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

/**
 * 検索需要テーマに合致する主要カテゴリ向けの固有タイトル・説明文
 */
export const CATEGORY_SEO_MAP: Record<
  string,
  { title: string; description: string; sitemapIncluded?: boolean }
> = {
  ベイスターズ: {
    title: "瀧脇笙古 横浜DeNAベイスターズ応援・BAY☆スタ記事一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんの横浜DeNAベイスターズ関連ニュース、セレモニアルピッチ、サンスポ特別版『BAY☆スタ』連載コラム、ハマスタ観戦記録をまとめた一覧ページです。",
    sitemapIncluded: true,
  },
  "テレビ・ラジオ": {
    title: "瀧脇笙古 テレビ・ラジオ出演情報一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんのテレビ・ラジオ出演情報、音楽特番、バラエティ番組、プロ野球ニュースMCなどの公式出演記録一覧です。",
    sitemapIncluded: true,
  },
  "マラソン・スポーツ": {
    title: "瀧脇笙古 マラソン（サブ4達成）・スポーツ・SASUKE記録一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんの東京マラソン サブ4達成記録、ランニング特集インタビュー、SASUKE挑戦などスポーツ関連の活動記録一覧です。",
    sitemapIncluded: true,
  },
  インタビュー: {
    title: "瀧脇笙古 インタビュー・対談記事一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんの雑誌・Webインタビューや対談記事の公式リンク・概要アーカイブ一覧です。",
    sitemapIncluded: true,
  },
  料理: {
    title: "瀧脇笙古 料理・クックアイドル関連記録一覧｜しょこらの部屋",
    description:
      "クックアイドルNo.1決定戦優勝など、＝LOVE 瀧脇笙古さんの料理に関する出演・企画・レシピ紹介の記録一覧です。",
    sitemapIncluded: true,
  },
  "音楽・ライブ": {
    title: "瀧脇笙古 音楽・ライブ・ドーム公演関連一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんのライブ・コンサート・東京ドーム公演・センター楽曲や音楽活動に関する記録一覧です。",
    sitemapIncluded: true,
  },
  公式情報: {
    title: "瀧脇笙古・＝LOVE 公式情報・イベント・グッズ一覧｜しょこらの部屋",
    description:
      "＝LOVE公式サイト発表のイベント・公演チケット・公式グッズなど、瀧脇笙古さん関連の公式情報アーカイブ一覧です。",
    sitemapIncluded: true,
  },
  ニュース: {
    title: "瀧脇笙古 ニュース・メディア掲載一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんのメディア掲載・トピックス・最新ニュースまとめ一覧です。",
    sitemapIncluded: true,
  },
  バラエティ: {
    title: "瀧脇笙古 バラエティ番組・企画出演一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんが出演したバラエティ番組や企画コンテンツの記録一覧です。",
    sitemapIncluded: true,
  },
  イベント: {
    title: "瀧脇笙古 イベント・発表会出演記録一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんが出演した各種イベント・発表会・セレモニー等の記録一覧です。",
    sitemapIncluded: true,
  },
  過去記事: {
    title: "瀧脇笙古 過去記事・初期活動アーカイブ一覧｜しょこらの部屋",
    description:
      "＝LOVE 瀧脇笙古さんのデビュー当時からの過去記事・活動記録をまとめたアーカイブ一覧です。",
    sitemapIncluded: true,
  },
};
