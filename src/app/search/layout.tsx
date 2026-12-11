import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({
  title: "サイト内検索｜しょこらの部屋",
  description:
    "＝LOVE 瀧脇笙古さんのニュース・出演情報・記事・動画をキーワードで検索できます。",
  path: "/search",
  noIndex: true,
});

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
