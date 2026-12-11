import type { Metadata } from "next";
import { YouTubeView } from "@/components/views/YouTubeView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = createPageMetadata({
  title: "瀧脇笙古 公式YouTube動画・ライブ映像一覧｜しょこらの部屋",
  description:
    "＝LOVE 瀧脇笙古さん出演のYouTube公式動画、センター曲『BPM170の君へ』『木漏れ日メゾフォルテ』、ライブ映像、バラエティ企画コレクションです。",
  path: "/youtube",
});

export default function YouTubePage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "MOVIE（公式動画一覧）", url: toAbsoluteUrl("/youtube") },
  ]);

  return (
    <>
      <JsonLd data={breadcrumb} />
      <YouTubeView />
    </>
  );
}
