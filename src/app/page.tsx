import type { Metadata } from "next";
import { HomeView } from "@/components/views/HomeView";
import { createPageMetadata, DEFAULT_TITLE, DEFAULT_DESCRIPTION } from "@/lib/site";

// HOMEのNOW / PICK UPが日付またぎ後も初期HTMLレベルで古くならないよう5分間隔ISRを有効化
export const revalidate = 300;

export const metadata: Metadata = createPageMetadata({
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  path: "/",
});

export default function HomePage() {
  return <HomeView />;
}
