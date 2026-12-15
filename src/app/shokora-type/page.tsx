import React, { Suspense } from "react";
import type { Metadata } from "next";
import { ShokoraTypeView } from "@/components/views/ShokoraTypeView";
import { createPageMetadata, toAbsoluteUrl } from "@/lib/site";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/JsonLd";

const DIAGNOSIS_CANONICAL_URL = toAbsoluteUrl("/shokora-type");
const DIAGNOSIS_OGP_IMAGE = toAbsoluteUrl("/images/shokora-type-ogp.png");

export const metadata: Metadata = createPageMetadata({
  title: "しょこらタイプ診断｜あなたはどんなしょこらタイプ？ - しょこらの部屋",
  description:
    "あなたはどんなしょこらタイプ？＝LOVE（イコラブ）瀧脇笙古さんの推し活スタイルを12の質問×3軸で8タイプに分析する「しょこらタイプ診断」。結果カード画像（1080×1350）の保存やXシェアにも対応した非公式ファン企画です。",
  path: "/shokora-type",
  ogImage: {
    url: DIAGNOSIS_OGP_IMAGE,
    width: 1200,
    height: 630,
    alt: "しょこらタイプ診断｜あなたはどんなしょこらタイプ？ - しょこらの部屋",
  },
});

export default function ShokoraTypePage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "ホーム", url: toAbsoluteUrl("/") },
    { name: "しょこらタイプ診断", url: DIAGNOSIS_CANONICAL_URL },
  ]);

  return (
    <>
      <JsonLd data={breadcrumb} />
      <Suspense
        fallback={
          <div className="max-w-[820px] mx-auto py-16 px-5 text-center text-xs font-mono text-[#8C694D]">
            しょこらタイプ診断を読み込んでいます...
          </div>
        }
      >
        <ShokoraTypeView />
      </Suspense>
    </>
  );
}
