import type { Metadata } from "next";
import { HomeView } from "@/components/views/HomeView";
import { createPageMetadata, DEFAULT_TITLE, DEFAULT_DESCRIPTION } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  path: "/",
});

export default function HomePage() {
  return <HomeView />;
}
