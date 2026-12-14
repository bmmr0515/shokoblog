import type { Category, LinkItem } from "@/types/blog";

export interface ThemeHighlight {
  badge: string;
  title: string;
  detail: string;
  sourceLabel: string;
}

export interface ThemeRelatedLink {
  href: string;
  label: string;
  badge: string;
  description: string;
}

export interface ThemeGuide {
  category: Category;
  subtitle: string;
  headline: string;
  lead: string;
  highlights: ThemeHighlight[];
  /** カテゴリ一致に加えて同一テーマとして統合表示するタグ */
  matchTags: string[];
  relatedLinks: ThemeRelatedLink[];
}

/**
 * 既存の確認済み一次情報（mockData.ts / ＝LOVE公式 / 出演媒体公式）のみに基づく
 * テーマ別独自まとめガイド定義。
 * ※推測・創作・外部記事の本文転載は一切含めない。
 */
export const THEME_GUIDES: Partial<Record<Category, ThemeGuide>> = {
  "テレビ・ラジオ": {
    category: "テレビ・ラジオ",
    subtitle: "TV & RADIO APPEARANCE GUIDE",
    headline: "瀧脇笙古さんのテレビ・ラジオ出演情報まとめ",
    lead:
      "＝LOVE（イコールラブ）瀧脇笙古さんが出演するテレビ番組・ラジオ番組の公式発表記録を時系列で整理したまとめページです。フジテレビONE『プロ野球ニュース』木曜MCとしてのレギュラー活動をはじめ、テレビ東京『出没！アド街ック天国』やテレビ朝日系『くりぃむクイズ ミラクル9』などの個人・選抜出演、さらに『NHK紅白歌合戦』『FNS歌謡祭』『ベストアーティスト』『Mステ』『CDTV』『Venue101』など＝LOVEとしての大型音楽特番出演情報を網羅しています。",
    highlights: [
      {
        badge: "レギュラーMC",
        title: "フジテレビONE『プロ野球ニュース』木曜MC",
        detail:
          "2026シーズンより山本杏奈さんとともに木曜MCを隔週交代で担当。野球愛と丁寧な進行でプロ野球専門長寿番組に出演。",
        sourceLabel: "フジテレビONE / ＝LOVE公式",
      },
      {
        badge: "個人バラエティ・情報番組",
        title: "『出没！アド街ック天国』『くりぃむクイズ ミラクル9』等",
        detail:
          "地元・横浜を特集する『出没！アド街ック天国』（横浜・日本大通り回）へのゲスト出演や、音嶋莉沙さんとの『ミラクル9』出演など地上波でも活躍の場を拡大。",
        sourceLabel: "テレビ東京 / テレビ朝日 / ＝LOVE公式",
      },
      {
        badge: "大型音楽特番（＝LOVE）",
        title: "紅白歌合戦初出場・FNS・Mステ・CDTV・Venue101",
        detail:
          "2026年は『第77回NHK紅白歌合戦』初出場決定をはじめ、FNS歌謡祭・ベストアーティスト・Mステ・CDTV・Venue101・年間ミュージックアワード2026など多数の特番に出演。",
        sourceLabel: "各局公式 / ＝LOVE公式",
      },
    ],
    matchTags: ["テレビ・ラジオ", "プロ野球ニュース", "音楽番組", "Mステ", "FNS歌謡祭"],
    relatedLinks: [
      {
        href: "/news",
        label: "最新ニュース一覧（NEWS）",
        badge: "LATEST",
        description: "直近の出演発表・放送予定・イベント情報を時系列で確認する",
      },
      {
        href: "/category/%E3%83%99%E3%82%A4%E3%82%B9%E3%82%BF%E3%83%BC%E3%82%BA",
        label: "横浜DeNAベイスターズ関連まとめ",
        badge: "BASEBALL",
        description: "プロ野球ニュースMC・副音声・BAY☆スタ連載・始球式記録を見る",
      },
      {
        href: "/profile",
        label: "瀧脇笙古 プロフィール",
        badge: "PROFILE",
        description: "基本情報・魅力の4ストーリー・主な実績を確認する",
      },
      {
        href: "/history",
        label: "HISTORY（2017〜現在の歩み）",
        badge: "ARCHIVE",
        description: "オーディションから現在までの軌跡を映像付き年表で辿る",
      },
    ],
  },

  "マラソン・スポーツ": {
    category: "マラソン・スポーツ",
    subtitle: "MARATHON & SPORTS ARCHIVE",
    headline: "瀧脇笙古さんのマラソン・スポーツ活動記録",
    lead:
      "＝LOVE 瀧脇笙古さんの大きな強みである「持久力」と「継続力」を象徴するマラソン・スポーツ活動の記録まとめです。2019年の『YOKOHAMA STAR☆NIGHT RUN』『横浜マラソン2019』から始まり、2021年の東京2020聖火リレー、2023年3月の『東京マラソン2023』でのサブ4（3時間57分06秒）達成、さらにはTBS『SASUKE』本戦・アイドル予選会や『オールスター感謝祭』赤坂5丁目ミニマラソンまで、確認済みの公式記録・インタビューを整理しています。",
    highlights: [
      {
        badge: "フルマラソン サブ4達成",
        title: "東京マラソン2023：3時間57分06秒で完走",
        detail:
          "2023年3月5日開催の『東京マラソン2023』で目標の4時間切り（サブ4）を達成。密着映像やその後のランニング専門インタビューでも大きな反響を呼びました。",
        sourceLabel: "＝LOVE公式特設 / 公式YouTube",
      },
      {
        badge: "SASUKE・ミニマラソン挑戦",
        title: "『SASUKE』＆『オールスター感謝祭』赤坂5丁目ミニマラソン",
        detail:
          "2020年『SASUKE2020』本戦出演、2025年『SASUKEアイドル予選会』＝LOVE代表参戦、2026年春『オールスター感謝祭』赤坂5丁目ミニマラソン出場と挑戦を継続。",
        sourceLabel: "TBS公式 / ＝LOVE公式",
      },
      {
        badge: "横浜・聖火リレーからの歩み",
        title: "横浜マラソン2019・東京2020聖火リレー",
        detail:
          "横浜ウォーカーのメディアランナーとして『横浜マラソン2019』に参戦。2021年6月には神奈川県の聖火ランナーとしてトーチキスに参加しました。",
        sourceLabel: "横浜ウォーカー / NHK公式",
      },
    ],
    matchTags: ["マラソン", "ランニング", "SASUKE", "スポーツ"],
    relatedLinks: [
      {
        href: "/profile",
        label: "瀧脇笙古 プロフィール・主な記録",
        badge: "PROFILE",
        description: "サブ4達成やクックアイドル優勝などプロフィール全体を見る",
      },
      {
        href: "/history",
        label: "HISTORY（活動年表ドキュメンタリー）",
        badge: "TIMELINE",
        description: "SASUKE・東京マラソン2023を含む2017年からの歩みを辿る",
      },
      {
        href: "/category/%E3%83%99%E3%82%A4%E3%82%B9%E3%82%BF%E3%83%BC%E3%82%BA",
        label: "横浜DeNAベイスターズ関連まとめ",
        badge: "BASEBALL",
        description: "もう一つの大きなライフワークである横浜・野球関連の記録を見る",
      },
      {
        href: "/quiz",
        label: "しょこら検定に挑戦する",
        badge: "QUIZ",
        description: "マラソンや活動記録に関するクイズでファン度をチェック",
      },
    ],
  },

  ベイスターズ: {
    category: "ベイスターズ",
    subtitle: "YOKOHAMA DeNA BAYSTARS ARCHIVE",
    headline: "瀧脇笙古さんと横浜DeNAベイスターズ",
    lead:
      "神奈川県横浜市出身で、横浜DeNAベイスターズの熱心なファンとして知られる瀧脇笙古さんの野球・横浜関連アーカイブです。サンケイスポーツ特別版『BAY☆スタ』での連載コラム『BAYSTARS=LOVE』（第43号で連載15回目）や横浜スタジアムでのセレモニアルピッチ、フジテレビONE『プロ野球ニュース』木曜MC就任、中継・副音声出演、さらに現地観戦の話題まで、確認済みの公式・報道記録を網羅しています。",
    highlights: [
      {
        badge: "人気連載コラム",
        title: "サンスポ特別版『BAY☆スタ』連載『BAYSTARS=LOVE』",
        detail:
          "サンケイスポーツ発行のベイスターズ専門誌『BAY☆スタ』でコラム連載を継続。2026年11月の第43号で15回目を迎え、選手対談なども実現しています。",
        sourceLabel: "サンケイスポーツ / PR TIMES / ＝LOVE公式",
      },
      {
        badge: "スタジアム＆中継出演",
        title: "横浜スタジアム セレモニアルピッチ＆中継・副音声出演",
        detail:
          "ハマスタでの始球式・セレモニアルピッチ登板をはじめ、FOD『横浜DeNAベイスターズ L!VE』、BS10プロ野球中継、GAORA SPORTS副音声企画など幅広く出演。",
        sourceLabel: "球団・各局公式 / ＝LOVE公式",
      },
      {
        badge: "番組MC＆現地観戦",
        title: "『プロ野球ニュース』木曜MC ＆ CS・日本シリーズ現地観戦",
        detail:
          "2026年から『プロ野球ニュース』木曜MCを務める一方、プライベートの現地観戦でも熱い応援を発信し、野球メディアからも度々紹介されています。",
        sourceLabel: "フジテレビONE / スポーツ報道各社",
      },
    ],
    matchTags: ["横浜DeNAベイスターズ", "BAY☆スタ", "始球式", "プロ野球ニュース"],
    relatedLinks: [
      {
        href: "/category/%E3%83%86%E3%83%AC%E3%83%93%E3%83%BB%E3%83%A9%E3%82%B8%E3%82%AA",
        label: "テレビ・ラジオ出演情報まとめ",
        badge: "TV / RADIO",
        description: "プロ野球ニュース木曜MCや地上波番組の出演記録を見る",
      },
      {
        href: "/category/%E3%83%9E%E3%83%A9%E3%82%BD%E3%83%B3%E3%83%BB%E3%82%B9%E3%83%9D%E3%83%BC%E3%83%84",
        label: "マラソン・スポーツ活動記録",
        badge: "SPORTS",
        description: "東京マラソン サブ4達成・横浜マラソン・SASUKEの記録を見る",
      },
      {
        href: "/profile",
        label: "瀧脇笙古 プロフィール",
        badge: "PROFILE",
        description: "横浜出身・好きなことを仕事に繋げてきた経歴を見る",
      },
      {
        href: "/history",
        label: "HISTORY（2017〜現在の歩み）",
        badge: "TIMELINE",
        description: "Chapter 09『YOKOHAMA』など9年間の軌跡を年表で見る",
      },
    ],
  },

  料理: {
    category: "料理",
    subtitle: "COOKING & GOURMET ARCHIVE",
    headline: "瀧脇笙古さんの料理・グルメ活動記録まとめ",
    lead:
      "＝LOVE（イコラブ）メンバー・瀧脇笙古（たきわきしょうこ／愛称：しょこちゃん）さんの料理・食に関する公式記録とYouTube企画をまとめたページです。2018年TIF『クックアイドルNo.1決定戦』優勝や本人考案レシピの企画、雑誌『MYOJO』のレシピ連載、さらに公式YouTube『イコラブ ノイミー ニアジョイ チャンネル』での餃子パーティや部長を務める「イコラブハンバーガー部」、横浜・神奈川のラーメンや食べ歩き企画まで確認済みの一次情報をもとに整理しています。",
    highlights: [
      {
        badge: "料理コンテスト優勝",
        title: "TIF2018『クックアイドルNo.1決定戦』優勝 ＆ レシピ企画",
        detail:
          "クックパッド×TOKYO IDOL FESTIVAL 2018のフード企画『クックアイドルNo.1決定戦』で予選を突破し、決勝ステージで見事優勝。その後も＝LOVE×シナモロール限定カフェスタンドで本人レシピ再現シナモンロール販売＆1日店長を務めるなど、料理の特技が公式企画へ広がりました。",
        sourceLabel: "TIF2018公式 / クックパッド / ＝LOVE公式",
      },
      {
        badge: "公式YouTube企画",
        title: "餃子パーティ・イコラブハンバーガー部・食べ歩き企画",
        detail:
          "公式YouTubeチャンネルでは、手作り餃子を振る舞う『イコラブ餃子パーティ！！！』をはじめ、部長を務める『イコラブハンバーガー部』、音嶋莉沙さんとの鎌倉食べ歩き、焼肉きんぐや盛岡わんこそば企画など、食にまつわる企画に多数出演しています。",
        sourceLabel: "イコラブ ノイミー ニアジョイ チャンネル",
      },
      {
        badge: "雑誌・地元グルメ紹介",
        title: "『MYOJO』レシピ連載 ＆ 横浜のラーメン・つけ麺紹介",
        detail:
          "集英社『MYOJO』の短期連載「＝LOVEのかわいいレシピ」掲載のほか、神奈川ゆかりのメンバーとして横浜のラーメン店『麺処 山一』を紹介したウォーカープラス企画や『つけ麺Walker』掲載記録など、料理・グルメ面のメディア掲載もまとめています。",
        sourceLabel: "＝LOVE公式 / ウォーカープラス / 紙媒体記録",
      },
    ],
    matchTags: [
      "料理",
      "クックアイドル",
      "グルメ",
      "ハンバーガー部",
      "食べ歩き",
      "ラーメン",
      "カフェ",
      "餃子パーティ",
      "大食い",
    ],
    relatedLinks: [
      {
        href: "/profile",
        label: "瀧脇笙古 プロフィール・基本情報",
        badge: "PROFILE",
        description: "たきわきしょうこ（しょこちゃん）の基本プロフィールや趣味・特技を見る",
      },
      {
        href: "/category/%E3%83%86%E3%83%AC%E3%83%93%E3%83%BB%E3%83%A9%E3%82%B8%E3%82%AA",
        label: "テレビ・ラジオ出演情報まとめ",
        badge: "TV / RADIO",
        description: "最新のテレビ出演・バラエティ・プロ野球ニュースMCの記録を見る",
      },
      {
        href: "/category/%E3%83%99%E3%82%A4%E3%82%B9%E3%82%BF%E3%83%BC%E3%82%BA",
        label: "横浜DeNAベイスターズ関連まとめ",
        badge: "BASEBALL",
        description: "地元・横浜やベイスターズ応援に関する連載・始球式記録を見る",
      },
      {
        href: "/youtube",
        label: "公式YouTube動画一覧（MOVIE）",
        badge: "MOVIE",
        description: "料理・食べ歩き以外の公式MV・ライブ映像・バラエティ動画も見る",
      },
    ],
  },
};

/**
 * テーマ別ページに表示するアイテムを抽出（カテゴリ一致＋関連タグ一致を重複なく降順ソート）
 */
export function getThemeFilteredItems(
  allItems: LinkItem[],
  category: Category
): LinkItem[] {
  const guide = THEME_GUIDES[category];
  const matched = allItems.filter((item) => {
    if (item.category === category) return true;
    if (!guide) return false;
    return item.tags.some((t) => guide.matchTags.includes(t));
  });

  const seen = new Set<string>();
  return matched
    .filter((i) => {
      if (seen.has(i.id)) return false;
      seen.add(i.id);
      return true;
    })
    .sort((a, b) => (a.publishedDate < b.publishedDate ? 1 : -1));
}

/**
 * 内容の関連性（共有タグ・関連カテゴリ）に基づいて、別カテゴリからおすすめ関連記事を抽出する
 */
export function getRelatedCrossCategoryItems(
  allItems: LinkItem[],
  currentCategory: Category,
  currentItemIds: Set<string>,
  limit = 4
): LinkItem[] {
  const guide = THEME_GUIDES[currentCategory];
  const targetTags = new Set<string>(guide?.matchTags ?? [currentCategory]);

  const scored = allItems
    .filter(
      (i) =>
        !currentItemIds.has(i.id) &&
        i.category !== currentCategory &&
        i.contentType !== "youtube" &&
        !i.youtubeURL
    )
    .map((item) => {
      let score = 0;
      for (const tag of item.tags) {
        if (targetTags.has(tag)) score += 3;
      }
      if (item.tags.includes("瀧脇笙古")) score += 1;
      if (item.category === "インタビュー" || item.category === "テレビ・ラジオ") {
        score += 1;
      }
      return { item, score };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.item.publishedDate.localeCompare(a.item.publishedDate);
    });

  return scored.slice(0, limit).map((x) => x.item);
}
