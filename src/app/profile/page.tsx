import type { Metadata } from "next";
import { ProfileView } from "@/components/views/ProfileView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = createPageMetadata({
  title: "瀧脇笙古（イコラブ／しょこちゃん）プロフィール・経歴｜しょこらの部屋",
  description:
    "＝LOVE（イコラブ）メンバー瀧脇笙古（たきわきしょうこ／愛称：しょこちゃん）のプロフィール。生年月日・神奈川県出身・サイリウムカラー・料理（クックアイドル優勝）・マラソンサブ4・ベイスターズ関連やプロ野球ニュースMCなど公式情報をもとに紹介。",
  path: "/profile",
});

const profilePageJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: toAbsoluteUrl("/profile"),
  name: "瀧脇笙古（イコラブ／しょこちゃん）プロフィール・経歴｜しょこらの部屋",
  inLanguage: "ja",
  mainEntity: {
    "@type": "Person",
    name: "瀧脇笙古",
    alternateName: ["たきわきしょうこ", "たきわき しょうこ", "しょこ", "しょこちゃん", "Shoko Takiwaki"],
    birthDate: "2001-07-09",
    birthPlace: "神奈川県",
    memberOf: {
      "@type": "MusicGroup",
      name: "=LOVE",
      alternateName: ["イコールラブ", "イコラブ"],
    },
    sameAs: [
      "https://equal-love.jp/feature/takiwaki_shoko",
      "https://x.com/shoko_takiwaki",
      "https://www.instagram.com/takiwaki_shoko_/",
    ],
  },
};

export default function ProfilePage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "プロフィール", url: toAbsoluteUrl("/profile") },
  ]);

  return (
    <>
      <JsonLd data={profilePageJsonLd} />
      <JsonLd data={breadcrumb} />
      <ProfileView />
    </>
  );
}
