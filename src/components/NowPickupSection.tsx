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
    id: "tv-dec12-14-2026",
    cardClassName: "bg-[#FFF9ED] border-2 border-[#F6C744] p-4 rounded-xl space-y-2.5 shadow-2xs flex flex-col justify-between",
    badgeClassName: "px-2.5 py-0.5 bg-[#F6C744] text-[#191919] font-mono font-black text-[10px] rounded-full flex items-center gap-1",
    icon: "tv",
    activeBadge: "12/12 地上波2番組＆12/14 CDTV",
    endedBadge: "12月メディア出演トピック",
    dateLabel: "12.12(土) / 12.14(月)",
    activeTitle: (
      <>
        12/12『アド街』＆『Venue101』出演！<br />
        12/14はCDTVクリスマス特番へ
      </>
    ),
    endedTitle: (
      <>
        『アド街』『Venue101』＆<br />
        CDTVクリスマス特番に出演！
      </>
    ),
    activeDescription:
      "12/12（土）21:00〜テレ東『出没！アド街ック天国』（横浜・日本大通り特集）に瀧脇笙古がゲスト出演、同日23:00〜NHK総合『Venue101』で＝LOVE『ラストノートしか知らない』を披露予定！さらに12/14（月）TBS系『CDTVクリスマス特番』で2曲メドレー披露予定です。",
    endedDescription:
      "12/12（土）テレ東『出没！アド街ック天国』（横浜・日本大通り回）＆NHK総合『Venue101』、12/14（月）TBS系『CDTVクリスマス特番』と注目のテレビ出演が続きました。今後は12/25『Mステ SUPER LIVE』、大晦日の紅白初出場へ続きます。",
    footerLabel: "アド街 / Venue101 / CDTV",
    linkLabel: "Venue101詳細 ↗",
    linkHref: "https://equal-love.jp/news/detail/12522",
    endAt: "2026-12-14T21:30:00+09:00",
  },
  {
    id: "dome-tickets-20261213",
    cardClassName: "bg-white border-2 border-[#E99A32] p-4 rounded-xl space-y-2.5 shadow-2xs flex flex-col justify-between",
    badgeClassName: "px-2.5 py-0.5 bg-[#191919] text-[#F6C744] font-mono font-extrabold text-[10px] rounded-full flex items-center gap-1",
    icon: "disc",
    activeBadge: "12/13(日)23:59締切",
    endedBadge: "ドーム公演チケット情報",
    dateLabel: "〜2026.12.13 23:59",
    activeTitle: (
      <>
        東京ドーム追加席種＆名古屋ドーム<br />
        FC先行チケット12/13まで受付中！
      </>
    ),
    endedTitle: (
      <>
        東京ドーム＆名古屋ドーム公演<br />
        FC抽選先行受付は12/13終了
      </>
    ),
    activeDescription:
      "2027年1月東京ドーム公演の追加席種（特殊席・注釈付き・見切れ・ステージバック席／今回受付限り）と、2月24・25日バンテリンドーム ナゴヤ公演のFC抽選先行が12月13日（日）23:59まで受付中です。",
    endedDescription:
      "2027年1月19・20日東京ドーム公演（追加席種）および2月24・25日バンテリンドーム ナゴヤ公演のFC抽選先行受付は12月13日をもって終了しました。最新情報は公式サイトをご確認ください。",
    footerLabel: "東京＆名古屋ドーム FC先行",
    linkLabel: "名古屋ドーム詳細 ↗",
    linkHref: "https://equal-love.jp/news/detail/12515",
    endAt: "2026-12-13T23:59:59+09:00",
  },
  {
    id: "fns-smartflash-202612",
    cardClassName: "bg-white border border-[#F0E4CE] hover:border-[#F6C744] p-4 rounded-xl space-y-2.5 shadow-2xs flex flex-col justify-between transition-colors",
    badgeClassName: "px-2 py-0.5 bg-[#FFF4C7] text-[#5C4533] font-mono font-bold text-[10px] rounded-full flex items-center gap-1 border border-[#F6C744]/40",
    icon: "sparkles",
    activeBadge: "瀧脇笙古 対談公開＆FNS出演",
    endedBadge: "瀧脇笙古 対談＆年末特番",
    dateLabel: "12.02 FNS / 12.05 公開",
    activeTitle: (
      <>
        Smart FLASH 相川七瀬対談公開＆<br />
        FNS歌謡祭コラボ・年末特番へ！
      </>
    ),
    endedTitle: (
      <>
        Smart FLASH 相川七瀬対談公開＆<br />
        FNS歌謡祭コラボ・年末特番まとめ
      </>
    ),
    activeDescription:
      "12/2『2026 FNS歌謡祭 第1夜』で相川七瀬コラボ『夢見る少女じゃいられない』＆2曲メドレーを披露！12/5にはSmart FLASHで相川七瀬×瀧脇笙古「BIG BANG対談」が公開。12/25 Mステ SUPER LIVE、大晦日の紅白初出場へ続きます。",
    endedDescription:
      "12/2『2026 FNS歌謡祭 第1夜』で相川七瀬コラボ『夢見る少女じゃいられない』＆2曲メドレーを披露。12/5公開のSmart FLASH「BIG BANG対談」ではコラボや国立競技場公演について語り合っています。",
    footerLabel: "Smart FLASH / FNS歌謡祭",
    linkLabel: "対談記事を読む ↗",
    linkHref: "https://smart-flash.jp/entertainment/interview/441608/",
    endAt: "2026-12-31T23:59:59+09:00",
  },
];

export const NowPickupSection: React.FC = () => {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  // 2027年2月26日以降はセクション自体を自動非表示
  if (now && now > new Date("2027-02-26T23:59:59+09:00")) {
    return null;
  }

  const renderIcon = (icon: PickupTopic["icon"]) => {
    if (icon === "tv") return <Tv className="w-3 h-3 text-[#191919]" />;
    if (icon === "sparkles") return <Sparkles className="w-3 h-3 text-[#E99A32]" />;
    return <Disc className="w-3 h-3 text-[#F6C744]" />;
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
            <span>最新出演・重要トピック (2026.12.09時点)</span>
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
