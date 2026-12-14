import type { Metadata } from "next";
import { Zen_Maru_Gothic } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getBaseUrl, DEFAULT_TITLE, DEFAULT_DESCRIPTION, SITE_NAME, toAbsoluteUrl } from "@/lib/site";
import { Analytics } from "@vercel/analytics/react";
import { JsonLd } from "@/components/JsonLd";

const zenMaruGothic = Zen_Maru_Gothic({
  subsets: ["latin"],
  weight: ["500", "700", "900"],
  display: "swap",
  variable: "--font-maru-gothic",
});

const baseUrl = getBaseUrl();
const gscVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  keywords: ["瀧脇笙古", "たきわきしょうこ", "=LOVE", "イコラブ", "しょこ", "しょこちゃん", "しょこらの部屋", "料理", "横浜DeNAベイスターズ", "マラソン", "ファンサイト"],
  alternates: {
    canonical: `${baseUrl}/`,
  },
  ...(gscVerification
    ? {
        verification: {
          google: gscVerification,
        },
      }
    : {}),
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: `${baseUrl}/`,
    type: "website",
    locale: "ja_JP",
    siteName: SITE_NAME,
    images: [
      {
        url: toAbsoluteUrl("/images/logo.png"),
        width: 1200,
        height: 800,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [toAbsoluteUrl("/images/logo.png")],
  },
  icons: {
    icon: [
      { url: "/images/favicon-64.png", sizes: "64x64", type: "image/png" },
    ],
    apple: [
      { url: "/images/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: "瀧脇笙古さん非公式ファンサイト しょこらの部屋",
  url: `${baseUrl}/`,
  description: DEFAULT_DESCRIPTION,
  inLanguage: "ja",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${baseUrl}/search?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adsenseClient = process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT || "ca-pub-4748794057004872";

  return (
    <html lang="ja" className={zenMaruGothic.variable}>
      <head>
        <JsonLd data={websiteJsonLd} />
        {adsenseClient && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="min-h-screen flex flex-col justify-between bg-[#FFFDF7] text-zinc-900 font-sans antialiased">
        <Header />
        <main className="flex-1 w-full">
          {children}
        </main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
