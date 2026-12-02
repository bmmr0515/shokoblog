"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Disc,
  Tv,
} from "lucide-react";

type PickupTopic = {
  id: string;
  cardClassName: string;
  badgeClassName: string;
  icon: "tv" | "sparkles" | "disc";
  activeBadge: string;
  endedBadge: string;
  dateLabel: string;
  activeTitle: React.ReactNode;
  endedTitle: React.ReactNode;
  activeDescription: string;
  endedDescription: string;
  footerLabel: string;
  linkLabel: string;
  linkHref: string;
  /** この日時（JST）を過ぎると自動的に終了後表記へ切り替わる */
  endAt?: string;
};

const PICKUP_TOPICS: PickupTopic[] = [
  {
    id: "fns-20261202",
    cardClassName: "bg-[#FFF9ED] border-2 border-[#F6C744] p-4 rounded-xl space-y-2.5 shadow-2xs flex flex-col justify-between",
    badgeClassName: "px-2.5 py-0.5 bg-[#F6C744] text-[#191919] font-mono font-black text-[10px] rounded-full flex items-center gap-1",
    icon: "tv",
    activeBadge: "12/2 18:30〜生放送",
    endedBadge: "年末音楽特番ラッシュ",
    dateLabel: "2026.12.02 放送",
    activeTitle: (
      <>
        『2026 FNS歌謡祭 第1夜』出演！<br />
        相川七瀬コラボ＆2曲メドレー予定
      </>
    ),
    endedTitle: (
      <>
        『2026 FNS歌謡祭 第1夜』ほか<br />
        年末大型音楽特番への出演が続く！
      </>
    ),
    activeDescription:
      "12/2（水）18:30〜生放送の『2026 FNS歌謡祭 第1夜』に出演予定！18:30頃に相川七瀬×＝LOVE『夢見る少女じゃいられない』、22:00頃に『お姫様の作り方』『恋、はじめました。』メドレー披露予定。11/27 Mステ・11/28 ベストアーティスト出演に続き、12/14 CDTV・12/25 Mステ SUPER LIVE・大晦日の紅白初出場へ続きます。",
    endedDescription:
      "11/27 Mステ、11/28 ベストアーティスト、12/2 FNS歌謡祭と大型音楽特番への出演を重ねる＝LOVE。今後も12/14『CDTVクリスマス特番』、12/25『Mステ SUPER LIVE』、大晦日の『第77回NHK紅白歌合戦』初出場と注目ステージが続きます。",
    footerLabel: "2026 FNS歌謡祭 第1夜",
    linkLabel: "出演詳細 ↗",
    linkHref: "https://equal-love.jp/news/detail/12385",
    endAt: "2026-12-02T23:18:00+09:00",
  },
  {
    id: "adomachi-flash-202612",
    cardClassName: "bg-white border-2 border-[#E99A32] p-4 rounded-xl space-y-2.5 shadow-2xs flex flex-col justify-between",
    badgeClassName: "px-2.5 py-0.5 bg-[#191919] text-[#F6C744] font-mono font-extrabold text-[10px] rounded-full flex items-center gap-1",
    icon: "sparkles",
    activeBadge: "瀧脇笙古 個人出演・掲載",
    endedBadge: "瀧脇笙古 メディア掲載・出演",
    dateLabel: "12.01 FLASH / 12.12 放送",
    activeTitle: (
      <>
        テレ東『出没！アド街ック天国』<br />
        出演決定＆『FLASH』対談掲載！
      </>
    ),
    endedTitle: (
      <>
        テレ東『出没！アド街ック天国』<br />
        出演＆『FLASH』対談掲載！
      </>
    ),
    activeDescription:
      "12/12（土）21:00〜放送のテレビ東京『出没！アド街ック天国』（特集：横浜 日本大通り）に瀧脇笙古が出演決定！さらに12/1発売の光文社『FLASH』（合併号）では、相川七瀬さんとの対談企画「BIG BANG対談［前編］」が掲載されています。",
    endedDescription:
      "12/12（土）放送のテレビ東京『出没！アド街ック天国』（特集：横浜 日本大通り）に瀧脇笙古が出演。さらに12/1発売の光文社『FLASH』（合併号）では、相川七瀬さんとの対談企画「BIG BANG対談［前編］」が掲載されています。",
    footerLabel: "アド街ック天国 / FLASH",
    linkLabel: "公式ニュース ↗",
    linkHref: "https://equal-love.jp/news/detail/12504",
    endAt: "2026-12-12T21:54:00+09:00",
  },
  {
    id: "tokyodome-goods-20261201",
    cardClassName: "bg-white border border-[#F0E4CE] hover:border-[#F6C744] p-4 rounded-xl space-y-2.5 shadow-2xs flex flex-col justify-between transition-colors",
    badgeClassName: "px-2 py-0.5 bg-[#FFF4C7] text-[#5C4533] font-mono font-bold text-[10px] rounded-full flex items-center gap-1 border border-[#F6C744]/40",
    icon: "disc",
    activeBadge: "事前配送終了・1月販売予定",
    endedBadge: "東京ドーム公演グッズ情報",
    dateLabel: "2027.01.19 — 01.20",
    activeTitle: (
      <>
        東京ドーム『全ては＝LOVE』<br />
        グッズ事前配送終了・1月事前販売へ
      </>
    ),
    endedTitle: (
      <>
        東京ドーム『全ては＝LOVE』<br />
        公式グッズラインナップ公開中
      </>
    ),
    activeDescription:
      "初の東京ドーム単独公演公式グッズの事前配送受付（11/25〜12/1）は終了しました。瀧脇笙古の個別マフラータオルやうちわ等は、2027年1月8日〜11日の池袋サンシャインシティ事前販売および公演当日販売（詳細後日発表）が予定されています。",
    endedDescription:
      "初の東京ドーム単独公演『全ては＝LOVE』公式グッズラインナップが公開中。瀧脇笙古の個別マフラータオルやうちわ、個別生写真セットなどの個別アイテムも展開されています。",
    footerLabel: "東京ドーム公演グッズ",
    linkLabel: "グッズ詳細 ↗",
    linkHref: "https://equal-love.jp/news/detail/12499",
    endAt: "2027-01-11T23:59:59+09:00",
  },
];

export const NowPickupSection: React.FC = () => {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  // 2027年1月21日以降はセクション自体を自動非表示
  if (now && now > new Date("2027-01-21T23:59:59+09:00")) {
    return null;
  }

  const renderIcon = (icon: PickupTopic["icon"]) => {
    if (icon === "tv") return <Tv className="w-3 h-3 text-[#191919]" />;
    if (icon === "sparkles") return <Sparkles className="w-3 h-3 text-[#F6C744]" />;
    return <Disc className="w-3 h-3 text-[#E99A32]" />;
  };

  return (
    <section className="space-y-4">
      
      {/* セクション共通ヘッダー */}
      <div className="flex items-end justify-between border-b-2 border-[#191919] pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#5C4533]">
            <span className="px-2 py-0.5 bg-[#F6C744] text-[#191919] font-mono font-black text-[10px] rounded-full uppercase">
              NOW / PICK UP
            </span>
            <span>最新出演・重要トピック (2026.12.02時点)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-wider font-mono text-[#191919]">
            NOW / PICK UP
          </h2>
        </div>

        <a
          href="https://equal-love.jp/schedule/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs font-bold text-[#5C4533] hover:text-[#E99A32] transition-colors flex items-center gap-1 shrink-0"
        >
          <span>公式スケジュール ↗</span>
        </a>
      </div>

      {/* PC: 3カラム横並び / スマホ: 縦並びのコンパクトカード */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PICKUP_TOPICS.map((topic) => {
          const isEnded = Boolean(now && topic.endAt && now > new Date(topic.endAt));

          return (
            <div key={topic.id} className={topic.cardClassName}>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={topic.badgeClassName}>
                    {renderIcon(topic.icon)}
                    <span>{isEnded ? topic.endedBadge : topic.activeBadge}</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#8C694D]">
                    {topic.dateLabel}
                  </span>
                </div>

                <h3 className="font-maru font-extrabold text-sm sm:text-base text-[#191919] leading-snug">
                  {isEnded ? topic.endedTitle : topic.activeTitle}
                </h3>

                <p className="text-xs text-[#5C4533] font-bold leading-relaxed font-sans">
                  {isEnded ? topic.endedDescription : topic.activeDescription}
                </p>
              </div>

              <div className="pt-2 border-t border-[#F0E4CE] flex items-center justify-between text-xs font-mono font-bold">
                <span className="text-[10px] text-[#8C694D]">{topic.footerLabel}</span>
                <a
                  href={topic.linkHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#5C4533] hover:text-[#191919] inline-flex items-center gap-0.5"
                >
                  <span>{topic.linkLabel}</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>

    </section>
  );
};
