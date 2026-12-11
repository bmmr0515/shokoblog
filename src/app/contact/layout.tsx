import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({
  title: "お問い合わせ｜しょこらの部屋",
  description:
    "＝LOVE 瀧脇笙古さんの非公式ファンサイト「しょこらの部屋」へのお問い合わせ・掲載修正依頼フォームです。",
  path: "/contact",
});

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
