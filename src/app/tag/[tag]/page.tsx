import type { Metadata } from "next";
import { TagView } from "@/components/views/TagView";
import { createPageMetadata } from "@/lib/site";

interface TagPageProps {
  params: {
    tag: string;
  };
}

export function generateMetadata({ params }: TagPageProps): Metadata {
  const tag = decodeURIComponent(params.tag);
  return createPageMetadata({
    title: `#${tag} の記事・リンク一覧｜しょこらの部屋`,
    description: `＝LOVE 瀧脇笙古さんに関する「#${tag}」タグの記事・動画アーカイブ一覧です。`,
    path: `/tag/${encodeURIComponent(tag)}`,
    // 多数の細分化タグページによる重複インデックスを防ぐため noindex, follow
    noIndex: true,
  });
}

export default function TagPage({ params }: TagPageProps) {
  return <TagView rawTag={params.tag} />;
}
