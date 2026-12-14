import type {
  AxisMetadata,
  DiagnosisAxisId,
  DiagnosisQuestion,
  ShokoraTypeCode,
  ShokoraTypeProfile,
} from "@/types/shokoraType";

export const SHOKORA_TYPE_VERSION = "1.0";

export const SHOKORA_AXES: Record<DiagnosisAxisId, AxisMetadata> = {
  A: {
    id: "A",
    englishLabel: "Discovery / Depth",
    japaneseLabel: "情報の楽しみ方",
    negativePole: {
      code: "F",
      label: "発見型",
      english: "Discovery",
      shortDescription: "最新の動きや新しい魅力にいち早く目を向ける傾向",
    },
    positivePole: {
      code: "D",
      label: "探究型",
      english: "Depth",
      shortDescription: "活動の歩みや背景、積み重ねを深く味わう傾向",
    },
  },
  B: {
    id: "B",
    englishLabel: "Planning / Instinct",
    japaneseLabel: "推し活のスタイル",
    negativePole: {
      code: "P",
      label: "計画型",
      english: "Planning",
      shortDescription: "予定や準備を整えながら着実に楽しむ傾向",
    },
    positivePole: {
      code: "I",
      label: "直感型",
      english: "Instinct",
      shortDescription: "その瞬間の気持ちや勢いを大切に楽しむ傾向",
    },
  },
  C: {
    id: "C",
    englishLabel: "Sharing / Immersion",
    japaneseLabel: "感動の味わい方",
    negativePole: {
      code: "S",
      label: "共有型",
      english: "Sharing",
      shortDescription: "誰かと一緒に喜びや感想を分かち合う傾向",
    },
    positivePole: {
      code: "M",
      label: "没入型",
      english: "Immersion",
      shortDescription: "自分のペースで余韻をじっくり味わう傾向",
    },
  },
};

/**
 * しょこらタイプ診断 Ver.1.0 正式設問データ（全12問）
 *
 * 位置バイアス防止設計：
 * 各軸（4問）の中で、表示位置 1〜4 番目に -2, -1, +1, +2 が
 * ちょうど1回ずつ出現するバランス配置（ラテン方格）を採用しています。
 * 同じ回答であれば常に同一結果となる決定論的設計です。
 */
export const SHOKORA_TYPE_QUESTIONS: DiagnosisQuestion[] = [
  {
    id: "Q1",
    number: 1,
    axis: "A",
    prompt: "笙古ちゃんの新しい出演情報を見つけた。最も気になるのは？",
    choices: [
      { key: "A", text: "まず最新情報を素早く確認する", score: -2 },
      { key: "B", text: "番組の内容や放送日時をチェックする", score: -1 },
      { key: "C", text: "これまでに似た番組へ出演したか調べる", score: 1 },
      { key: "D", text: "過去の活動とのつながりまで知りたくなる", score: 2 },
    ],
  },
  {
    id: "Q2",
    number: 2,
    axis: "B",
    prompt: "楽しみにしている番組の放送日。あなたの過ごし方は？",
    choices: [
      { key: "C", text: "その日の気分で視聴方法を決める", score: 1 },
      { key: "A", text: "事前に予定を空けて視聴環境を整える", score: -2 },
      { key: "D", text: "直前に気づいても、その場の勢いで楽しむ", score: 2 },
      { key: "B", text: "放送時間を確認しておく", score: -1 },
    ],
  },
  {
    id: "Q3",
    number: 3,
    axis: "C",
    prompt: "笙古ちゃんの印象的なシーンを見た直後、あなたは？",
    choices: [
      { key: "B", text: "同じシーンを見た人の感想を探す", score: -1 },
      { key: "D", text: "しばらく自分の中だけで大切に味わう", score: 2 },
      { key: "A", text: "誰かにすぐ感想を伝えたい", score: -2 },
      { key: "C", text: "もう一度見返して余韻を楽しむ", score: 1 },
    ],
  },
  {
    id: "Q4",
    number: 4,
    axis: "A",
    prompt: "「しょこらの部屋」を開いたとき、最初に見たいものは？",
    choices: [
      { key: "D", text: "デビューから現在までの活動年表", score: 2 },
      { key: "C", text: "活動ジャンル別のまとめ", score: 1 },
      { key: "B", text: "直近の出演予定", score: -1 },
      { key: "A", text: "今日の最新ニュース", score: -2 },
    ],
  },
  {
    id: "Q5",
    number: 5,
    axis: "B",
    prompt: "気になる公式動画が複数公開された。どう見る？",
    choices: [
      { key: "A", text: "視聴する順番を決めてじっくり見る", score: -2 },
      { key: "C", text: "気になった動画から自由に見る", score: 1 },
      { key: "B", text: "時間を確保して順番に見る", score: -1 },
      { key: "D", text: "その瞬間の気分で次々と再生する", score: 2 },
    ],
  },
  {
    id: "Q6",
    number: 6,
    axis: "C",
    prompt: "特に好きな公式動画を見つけた。あなたは？",
    choices: [
      { key: "D", text: "何度も見返して自分だけの楽しみにする", score: 2 },
      { key: "A", text: "友達にもおすすめしたい", score: -2 },
      { key: "C", text: "自分のお気に入りとして保存する", score: 1 },
      { key: "B", text: "Xで他のファンの感想を見たい", score: -1 },
    ],
  },
  {
    id: "Q7",
    number: 7,
    axis: "A",
    prompt: "笙古ちゃんの活動で、新しい発見があったときは？",
    choices: [
      { key: "B", text: "関連する最新ニュースを探す", score: -1 },
      { key: "D", text: "過去の記録までさかのぼって理解したい", score: 2 },
      { key: "A", text: "次にどんな活動があるか気になる", score: -2 },
      { key: "C", text: "発見した内容をもう少し調べる", score: 1 },
    ],
  },
  {
    id: "Q8",
    number: 8,
    axis: "B",
    prompt: "ライブやイベントを楽しむとき、自分に近いのは？",
    choices: [
      { key: "D", text: "予想外の展開こそ思い出になる", score: 2 },
      { key: "B", text: "最低限の予定を決めて安心して参加する", score: -1 },
      { key: "C", text: "現地の雰囲気に合わせて楽しむ", score: 1 },
      { key: "A", text: "情報収集や持ち物の準備も楽しみの一部", score: -2 },
    ],
  },
  {
    id: "Q9",
    number: 9,
    axis: "C",
    prompt: "応援していてうれしいニュースが届いた。どうしたい？",
    choices: [
      { key: "A", text: "ファンのみんなと喜びを分かち合いたい", score: -2 },
      { key: "C", text: "自分の中で静かに喜びたい", score: 1 },
      { key: "B", text: "親しい人と感想を話したい", score: -1 },
      { key: "D", text: "そのニュースをじっくりかみしめたい", score: 2 },
    ],
  },
  {
    id: "Q10",
    number: 10,
    axis: "A",
    prompt: "過去の笙古ちゃんの活動を振り返るときは？",
    choices: [
      { key: "C", text: "活動ごとの変化を比較したい", score: 1 },
      { key: "A", text: "最近話題になった活動から見たい", score: -2 },
      { key: "D", text: "時系列で積み重ねを理解したい", score: 2 },
      { key: "B", text: "気になった年の出来事を見たい", score: -1 },
    ],
  },
  {
    id: "Q11",
    number: 11,
    axis: "B",
    prompt: "推し活で突然うれしい発表があったときは？",
    choices: [
      { key: "B", text: "内容を確認して方針を決める", score: -1 },
      { key: "D", text: "思い立った瞬間に行動する", score: 2 },
      { key: "A", text: "必要な情報を整理してから動く", score: -2 },
      { key: "C", text: "わくわくした気持ちのまま動く", score: 1 },
    ],
  },
  {
    id: "Q12",
    number: 12,
    axis: "C",
    prompt: "笙古ちゃんを応援してきた思い出について、最も近いのは？",
    choices: [
      { key: "C", text: "自分の中に残っていることが大切", score: 1 },
      { key: "B", text: "感想を共有できるとうれしい", score: -1 },
      { key: "D", text: "誰にも話していない思い出にも価値がある", score: 2 },
      { key: "A", text: "みんなで話せる思い出が好き", score: -2 },
    ],
  },
];

export const SHOKORA_TYPE_ORDER: ShokoraTypeCode[] = [
  "FPS",
  "FPM",
  "FIS",
  "FIM",
  "DPS",
  "DPM",
  "DIS",
  "DIM",
];

/**
 * 全8タイプ 結果データ（すべて個別執筆・ポジティブ設計）
 * 判定対象はファンの「推し活スタイル」であり、本人や利用者の性格を断定しません。
 */
export const SHOKORA_TYPES: Record<ShokoraTypeCode, ShokoraTypeProfile> = {
  FPS: {
    code: "FPS",
    number: "01",
    name: "最前線のしょこらアンバサダー",
    englishSubtitle: "FRONTLINE AMBASSADOR",
    catchphrase: "最新情報も準備も抜かりなく、喜びを広げる推進役",
    summary:
      "新しい出演情報やイベント発表をいち早くキャッチし、予定を整えて万全の態勢で楽しむ行動派タイプ。うれしいニュースや印象的な場面に出会うと、その熱量を周囲のファンや友人にも自然と届けたくなる温かさがあります。情報をわかりやすく整理して共有する力に長けており、あなたの発信をきっかけに笙古ちゃんの魅力へ気づく人も少なくないはずです。",
    coreValue: "いま起きている動きを逃さず、応援の輪を心地よく広げていくこと",
    strengths: [
      "番組やライブの日程を早めに押さえ、気持ちよく当日を迎えられる",
      "見つけた最新トピックや見どころをわかりやすく周囲へ伝えられる",
      "話題の出演回や記念日を、ファンの仲間とリアルタイムで盛り上がれる",
    ],
    supportTip:
      "情報収集のスピードが強みだからこそ、ときどき過去の活動記録も振り返ると、いまの活躍を語る言葉にさらに厚みが生まれます。",
    recommendedContents: [
      {
        title: "NEWS（最新ニュース・出演情報）",
        description: "テレビ・ラジオ出演や最新イベント情報をいち早くチェック",
        href: "/news",
        badge: "LATEST",
      },
      {
        title: "しょこら検定に挑戦",
        description: "診断のあとは検定に挑んで、結果をXでシェアしよう",
        href: "/quiz",
        badge: "QUIZ",
      },
    ],
    iconKind: "ambassador",
    palette: {
      accent: "#D97706",
      accentSoft: "#F6C744",
      tintBg: "#FFF9ED",
      border: "#F6C744",
      canvasAccentBg: "#FFF1CC",
    },
    shareHook: "最新トピックを素早くキャッチして、応援の楽しさを広げるタイプ！",
  },

  FPM: {
    code: "FPM",
    number: "02",
    name: "しょこら情報ナビゲーター",
    englishSubtitle: "PRECISION NAVIGATOR",
    catchphrase: "最新スケジュールをスマートに整え、自分のペースで満喫",
    summary:
      "最新の出演予定や公式発表を丁寧に確認し、自分の暮らしのリズムに合わせて無理なく楽しむスマートな応援スタイル。周囲の盛り上がりに流されすぎず、整えた環境で番組や動画をじっくり味わう時間に充実感を覚えます。放送日時や関連リンクをきちんと押さえておける堅実さがあるため、忙しい時期でも取りこぼしなく長く応援を続けられるタイプです。",
    coreValue: "最新の動きを把握しながら、自分にとって心地よいペースを守ること",
    strengths: [
      "出演スケジュールや公式情報を整理し、見たい回を着実に押さえられる",
      "落ち着いた視聴環境を整えて、細かな表情やコメントまで見逃さない",
      "生活リズムと推し活をバランスよく両立し、長く楽しみ続けられる",
    ],
    supportTip:
      "気になるテーマ別まとめをブックマークしておくと、隙間時間でも効率よく最新トピックと関連記録を行き来できます。",
    recommendedContents: [
      {
        title: "テレビ・ラジオ出演情報まとめ",
        description: "レギュラー番組から大型特番まで、出演記録をまとめて確認",
        href: "/category/%E3%83%86%E3%83%AC%E3%83%93%E3%83%BB%E3%83%A9%E3%82%B8%E3%82%AA",
        badge: "TV / RADIO",
      },
      {
        title: "NEWS（最新ニュース一覧）",
        description: "種別フィルターで出演情報や公式発表をスマートに絞り込み",
        href: "/news",
        badge: "NEWS",
      },
    ],
    iconKind: "navigator",
    palette: {
      accent: "#B45309",
      accentSoft: "#F59E0B",
      tintBg: "#FEF9EE",
      border: "#F3D38C",
      canvasAccentBg: "#FDEFD1",
    },
    shareHook: "最新情報をスマートに整理して、自分のペースでじっくり楽しむタイプ！",
  },

  FIS: {
    code: "FIS",
    number: "03",
    name: "しょこらムードメーカー",
    englishSubtitle: "BRIGHT MOODMAKER",
    catchphrase: "わくわくした瞬間をそのまま届け、場を明るくする存在",
    summary:
      "「これ素敵！」と感じた瞬間のときめきを大切にし、その場の勢いと明るさで推し活を思いきり楽しむタイプです。細かい段取りに縛られすぎず、新しい動画や話題の出演に軽やかに飛び込めるフットワークの軽さが魅力。うれしい気持ちや面白い発見をすぐ誰かと分かち合いたくなるため、タイムラインや会話に自然とポジティブな空気を生み出せます。",
    coreValue: "心が動いた瞬間の鮮度と、みんなで笑い合う楽しさを大切にすること",
    strengths: [
      "新しい企画や動画にも気軽に触れ、旬の楽しさをすぐ味わえる",
      "素直な感想やリアクションで、周囲のファンとも距離を縮めやすい",
      "ライブや番組のハプニングや予想外の展開も前向きな思い出にできる",
    ],
    supportTip:
      "その日の気分で公式動画をつまみ食いしたり、しょこら検定で遊んだりすると、思わぬお気に入りシーンとの出会いが増えます。",
    recommendedContents: [
      {
        title: "MOVIE（公式YouTube動画一覧）",
        description: "MV・ライブ映像・バラエティ企画を気分に合わせてすぐ再生",
        href: "/youtube",
        badge: "MOVIE",
      },
      {
        title: "しょこら検定に挑戦",
        description: "初級・中級・上級の3コースで楽しく遊んで結果をシェア",
        href: "/quiz",
        badge: "QUIZ",
      },
    ],
    iconKind: "moodmaker",
    palette: {
      accent: "#EA580C",
      accentSoft: "#FB923C",
      tintBg: "#FFF7ED",
      border: "#FDBA74",
      canvasAccentBg: "#FFEDD5",
    },
    shareHook: "わくわくした瞬間の熱量をそのまま届けて、場を明るくするタイプ！",
  },

  FIM: {
    code: "FIM",
    number: "04",
    name: "ときめきハンター",
    englishSubtitle: "SPARKLE HUNTER",
    catchphrase: "直感で惹かれた瞬間を拾い集める、自由な感性の持ち主",
    summary:
      "いま目の前で光った表情やフレーズにすっと心を掴まれ、その感覚を自分だけの宝物のように味わうタイプです。義務感で情報を追いかけるのではなく、「今日はこれが観たい」という素直な気分を道しるべにするからこそ、推し活がいつでも新鮮で自由な時間になります。お気に入りの動画やカットを何度も見返し、静かに笑顔になれる感性の豊かさが魅力です。",
    coreValue: "自分の直感で「好き」と感じた瞬間を、飾らず自由に楽しむこと",
    strengths: [
      "その日の気分にぴったり合う動画や話題を軽やかに見つけられる",
      "人と同じ楽しみ方にこだわらず、自分だけの推しポイントを発見できる",
      "お気に入りのシーンを繰り返し再生し、日常のエネルギーに変えられる",
    ],
    supportTip:
      "公式動画一覧や料理・グルメまとめなど、視覚的に楽しいページをふらっと覗いてみると、新しいお気に入りが見つかりやすいです。",
    recommendedContents: [
      {
        title: "MOVIE（公式動画コレクション）",
        description: "センター楽曲やショート動画まで直感で選んで楽しめる一覧",
        href: "/youtube",
        badge: "MOVIE",
      },
      {
        title: "料理・グルメ活動記録まとめ",
        description: "クックアイドル優勝や餃子パーティ・ハンバーガー部企画を満喫",
        href: "/category/%E6%96%99%E7%90%86",
        badge: "COOKING",
      },
    ],
    iconKind: "hunter",
    palette: {
      accent: "#CA8A04",
      accentSoft: "#FACC15",
      tintBg: "#FEFCE8",
      border: "#FDE047",
      canvasAccentBg: "#FEF3C7",
    },
    shareHook: "直感で惹かれた「好き」の瞬間を自由に集めて楽しむタイプ！",
  },

  DPS: {
    code: "DPS",
    number: "05",
    name: "しょこらクロニクラー",
    englishSubtitle: "DEDICATED CHRONICLER",
    catchphrase: "積み重ねた軌跡を丁寧に紐解き、魅力を語り継ぐ案内人",
    summary:
      "現在の活躍だけでなく、そこに至るまでの努力や過去の活動とのつながりをしっかり辿りながら応援するタイプです。準備や情報整理も苦にならず、年表やジャンル別の記録を踏まえて見どころを言葉にできるのが大きな強み。新しく興味を持った人にも「ここが素敵だよ」と背景ごと温かく紹介できるため、頼もしいガイド役として存在感を放ちます。",
    coreValue: "これまでの歩みへの敬意を持ち、魅力の背景ごと誰かに伝えること",
    strengths: [
      "過去の活動と現在の出演を結びつけ、成長の物語を立体的に楽しめる",
      "年表や特集記事を計画的に読み解き、要点をわかりやすく整理できる",
      "初めて知る人にも伝わる言葉で、笙古ちゃんの魅力を丁寧に語れる",
    ],
    supportTip:
      "HISTORYとテーマ別アーカイブを行き来すると、マラソンや野球・料理など多方面の歩みが一本の線としてさらに鮮やかにつながります。",
    recommendedContents: [
      {
        title: "HISTORY（2017〜現在の活動年表）",
        description: "オーディションから現在までの歩みを10チャプター映像で辿る",
        href: "/history",
        badge: "HISTORY",
      },
      {
        title: "瀧脇笙古 プロフィール・経歴",
        description: "基本情報・4つの魅力ストーリー・主な記録を一覧で振り返る",
        href: "/profile",
        badge: "PROFILE",
      },
    ],
    iconKind: "chronicler",
    palette: {
      accent: "#9A3412",
      accentSoft: "#E99A32",
      tintBg: "#FFF8EB",
      border: "#E6C18A",
      canvasAccentBg: "#FBEBD0",
    },
    shareHook: "これまでの歩みと背景を丁寧に紐解き、魅力を語り継ぐタイプ！",
  },

  DPM: {
    code: "DPM",
    number: "06",
    name: "しょこら研究家",
    englishSubtitle: "ARCHIVE RESEARCHER",
    catchphrase: "一次情報と年表を丹念に読み解く、静かな探究者",
    summary:
      "気になるトピックを見つけると、出典や過去の記録までさかのぼって納得いくまで調べたくなる知的な応援スタイル。時間を確保して年別アーカイブや特集記事を順を追って読み込むことで、ひとつひとつの出来事が持つ意味を深く理解できます。派手に発信しなくても、確かな知識と丁寧なまなざしで推しを支え続ける、芯の強い探究心を持ったタイプです。",
    coreValue: "確かな記録に向き合い、活動の積み重ねを深く正確に理解すること",
    strengths: [
      "年別アーカイブや公式出典をたどり、活動の文脈を体系的に把握できる",
      "一つのジャンルを掘り下げて、細かな変化や努力の跡に気づける",
      "落ち着いた探究スタイルで、一過性ではない深い愛着を育てられる",
    ],
    supportTip:
      "ベイスターズ・マラソン・料理などジャンル別のまとめページを順番に読み比べると、継続力が仕事に結びついてきた軌跡がより深く味わえます。",
    recommendedContents: [
      {
        title: "横浜DeNAベイスターズまとめ",
        description: "BAY☆スタ連載・始球式・MC就任までの歩みを一次情報で整理",
        href: "/category/%E3%83%99%E3%82%A4%E3%82%B9%E3%82%BF%E3%83%BC%E3%82%BA",
        badge: "ARCHIVE",
      },
      {
        title: "マラソン・スポーツ活動記録",
        description: "横浜マラソンから東京マラソンサブ4・SASUKEまでの記録を辿る",
        href: "/category/%E3%83%9E%E3%83%A9%E3%82%BD%E3%83%B3%E3%83%BB%E3%82%B9%E3%83%9D%E3%83%BC%E3%83%84",
        badge: "SPORTS",
      },
    ],
    iconKind: "researcher",
    palette: {
      accent: "#5C4533",
      accentSoft: "#D4A359",
      tintBg: "#FAF6EE",
      border: "#DECBA8",
      canvasAccentBg: "#F3E8D2",
    },
    shareHook: "一次情報や過去の記録を丹念にたどり、活動の深みを楽しむタイプ！",
  },

  DIS: {
    code: "DIS",
    number: "07",
    name: "しょこらストーリーテラー",
    englishSubtitle: "HEARTFELT STORYTELLER",
    catchphrase: "成長の物語に心を動かし、熱い言葉で共感を呼ぶ人",
    summary:
      "活動の背景にある物語や努力の過程に強く心を動かされ、その感動をそのまま温度のある言葉で分かち合いたくなるタイプです。気になった出来事から直感的に過去の映像やインタビューへ飛び、気づけば胸が熱くなっていることも多いはず。「あのときの経験がいまに繋がっている」と感じた瞬間のエモさを周囲と語り合うことで、応援の喜びが何倍にも広がります。",
    coreValue: "物語の熱量に素直に心を揺らし、感動を誰かと響き合わせること",
    strengths: [
      "成長のストーリーや節目のエピソードに豊かな共感力で寄り添える",
      "気になった動画や記事から芋づる式に新たな魅力を発見できる",
      "心のこもった感想で、同じファンの共感や語らいを生み出せる",
    ],
    supportTip:
      "HISTORYの映像チャプターやインタビュー記事を見返したあと、印象に残った一場面を言葉にしてみると、自分だけの推し語りが見つかります。",
    recommendedContents: [
      {
        title: "HISTORY（ドキュメンタリー年表）",
        description: "ダンス未経験からの挑戦と成長の物語を映像で振り返る",
        href: "/history",
        badge: "STORY",
      },
      {
        title: "関連記事・インタビュー一覧",
        description: "本人の言葉や対談記事から想いの軌跡を読み解く",
        href: "/articles",
        badge: "ARTICLES",
      },
    ],
    iconKind: "storyteller",
    palette: {
      accent: "#C2410C",
      accentSoft: "#F59E0B",
      tintBg: "#FFF7F0",
      border: "#F3C19D",
      canvasAccentBg: "#FDE7D4",
    },
    shareHook: "成長の物語に心を動かされ、温度のある言葉で共感を広げるタイプ！",
  },

  DIM: {
    code: "DIM",
    number: "08",
    name: "しょこらメモリーキーパー",
    englishSubtitle: "QUIET MEMORY KEEPER",
    catchphrase: "心に残る軌跡と余韻を、静かに大切にしまい込む守護者",
    summary:
      "ひとつひとつの活動やステージの記憶を、急がず騒がず自分だけの大切な時間として守り続けるタイプです。ふと思い出した瞬間に過去の映像や記事を開き、あの頃の努力や笑顔を静かにかみしめるひとときに深い幸せを感じます。誰かに見せるためではなく、自分の中に確かに積み重なった思い出そのものに価値を見出せる、温かく誠実な応援スタイルの持ち主です。",
    coreValue: "誰かと比べず、自分の中に残る大切な記憶と余韻を慈しむこと",
    strengths: [
      "お気に入りの映像や節目の記録を、何度でも新鮮な気持ちで味わえる",
      "周囲のスピードに焦らず、自分の心が求めるタイミングで寄り添える",
      "言葉にしない小さな感動や思い出も、長く大切に持ち続けられる",
    ],
    supportTip:
      "静かな夜や休日にHISTORYや公式動画アーカイブをゆっくり巡ると、これまで応援してきた時間の温かさを改めて感じられます。",
    recommendedContents: [
      {
        title: "HISTORY（2017〜現在の歩み）",
        description: "大切な節目の映像を自分のペースで静かに振り返る",
        href: "/history",
        badge: "MEMORY",
      },
      {
        title: "MOVIE（公式動画アーカイブ）",
        description: "何度でも見返したいセンター曲やライブ映像コレクション",
        href: "/youtube",
        badge: "ARCHIVE",
      },
    ],
    iconKind: "keeper",
    palette: {
      accent: "#78533A",
      accentSoft: "#E6B85C",
      tintBg: "#FCF8F0",
      border: "#E6D2B5",
      canvasAccentBg: "#F5E9D3",
    },
    shareHook: "心に残る軌跡と余韻を、自分だけの宝物のように大切にするタイプ！",
  },
};
