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
export const DEFAULT_TITLE = "瀧脇笙古（＝LOVE／イコラブ）非公式ファンサイト｜しょこらの部屋";
export const DEFAULT_DESCRIPTION =
  "＝LOVE（イコラブ）瀧脇笙古（たきわきしょうこ／しょこちゃん）の非公式ファンサイト。最新ニュースやテレビ・ラジオ出演情報、プロフィール、料理・マラソン・ベイスターズ活動記録、公式動画、しょこら検定をまとめています。";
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
    title: "瀧脇笙古と横浜DeNAベイスターズまとめ｜BAY☆スタ・MC｜しょこらの部屋",
    description:
      "＝LOVE（イコラブ）瀧脇笙古（しょこちゃん）の横浜DeNAベイスターズ関連記録まとめ。サンスポ『BAY☆スタ』連載コラム、ハマスタ始球式、プロ野球ニュース木曜MC、中継・副音声出演や観戦記録を整理しています。",
    sitemapIncluded: true,
  },
  "テレビ・ラジオ": {
    title: "瀧脇笙古（イコラブ）テレビ・ラジオ出演情報まとめ｜しょこらの部屋",
    description:
      "＝LOVE（イコラブ）瀧脇笙古（しょこちゃん）のテレビ・ラジオ出演情報まとめ。プロ野球ニュース木曜MC、アド街ック天国・ミラクル9などのバラエティ出演、紅白・FNS・Mステなど大型音楽特番の公式記録を時系列で整理しています。",
    sitemapIncluded: true,
  },
  "マラソン・スポーツ": {
    title: "瀧脇笙古 マラソン（サブ4）・SASUKE活動記録まとめ｜しょこらの部屋",
    description:
      "＝LOVE（イコラブ）瀧脇笙古（しょこちゃん）のマラソン・スポーツ活動記録まとめ。東京マラソン2023サブ4（3時間57分06秒）達成、横浜マラソン、聖火リレー、SASUKEやミニマラソン挑戦の公式記録を整理しています。",
    sitemapIncluded: true,
  },
  インタビュー: {
    title: "瀧脇笙古 インタビュー・対談記事一覧｜しょこらの部屋",
    description:
      "＝LOVE（イコラブ）瀧脇笙古（しょこちゃん）の雑誌・Webインタビューや対談記事の公式リンク・概要アーカイブ一覧です。",
    sitemapIncluded: true,
  },
  料理: {
    title: "瀧脇笙古の料理・グルメまとめ｜クックアイドル優勝・レシピ｜しょこらの部屋",
    description:
      "＝LOVE（イコラブ）瀧脇笙古（しょこちゃん）の料理・食に関する公式記録まとめ。TIF『クックアイドルNo.1決定戦』優勝やMYOJOレシピ企画、公式YouTubeの餃子パーティ・ハンバーガー部・食べ歩き、横浜のラーメン紹介まで一覧で整理しています。",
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
