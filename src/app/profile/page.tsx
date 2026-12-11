import type { Metadata } from "next";
import { ProfileView } from "@/components/views/ProfileView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = createPageMetadata({
  title: "瀧脇笙古 プロフィール・経歴・活動記録｜しょこらの部屋",
  description:
    "＝LOVE（イコールラブ）瀧脇笙古（しょこちゃん）のプロフィール。生年月日・神奈川県出身・横浜DeNAベイスターズ愛・東京マラソン サブ4達成・クックアイドル優勝・プロ野球ニュース木曜MCなど主な活動記録を紹介。",
  path: "/profile",
});

const profilePageJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: toAbsoluteUrl("/profile"),
  name: "瀧脇笙古 プロフィール・経歴・活動記録｜しょこらの部屋",
  inLanguage: "ja",
  mainEntity: {
    "@type": "Person",
    name: "瀧脇笙古",
    alternateName: ["たきわき しょうこ", "しょこ", "しょこちゃん", "Shoko Takiwaki"],
    birthDate: "2001-07-09",
    birthPlace: "神奈川県",
    memberOf: {
      "@type": "MusicGroup",
      name: "=LOVE",
      alternateName: "イコールラブ",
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
