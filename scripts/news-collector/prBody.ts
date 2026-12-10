import type { CollectorRunReport, NewsCandidate } from "./types";

function escapeMd(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function renderCandidateTable(candidates: NewsCandidate[]): string {
  if (candidates.length === 0) {
    return "_該当なし_\n";
  }

  const lines = [
    "| 区分 | 関連度 | 発表日 | 放送/開催日 | タイトル | 検証状態 | 出典 |",
    "| :--- | :---: | :---: | :---: | :--- | :---: | :--- |",
  ];

  for (const c of candidates) {
    const kindLabel =
      c.reviewStatus === "update_candidate"
        ? `続報更新 (${c.duplicateOf ?? "-"})`
        : c.verificationStatus === "verified"
          ? "新規（公開下書き済）"
          : "要確認（公開保留）";
    lines.push(
      `| ${kindLabel} | ${c.relevanceScore} | ${c.publishedAt} | ${c.eventDate ?? "-"} | ${escapeMd(c.title)} | \`${c.verificationStatus}\` | [${escapeMd(c.sourceName)}](${c.sourceUrl}) |`
    );
  }

  return `${lines.join("\n")}\n`;
}

export function buildPrTitle(report: CollectorRunReport): string {
  const newCount = report.newCandidates.length;
  const verifyCount = report.needsVerificationCandidates.length;
  const updateCount = report.updateCandidates.length;
  return `chore(news): 新着記事候補の自動収集 (${report.runDateJst} / 新規${newCount}・要確認${verifyCount}・更新${updateCount})`;
}

export function buildPrBody(report: CollectorRunReport): string {
  const sections: string[] = [];

  sections.push(`# しょこらの部屋｜新着記事候補レビュー PR`);
  sections.push(
    `- **取得日時（JST）**: \`${report.runAtJst}\`\n- **収集対象期間**: 過去 ${report.lookbackDays} 日間（遅延耐性あり・過去記事誤登録防止）\n- **公開承認ルール**: この PR が \`main\` にマージされるまで本番サイトには反映されません。`
  );

  // 1. 新規記事候補（一次確認済み・公開下書き反映済み）
  sections.push(`## 1. 新規記事候補（一次確認済み・マージで公開対象）`);
  sections.push(renderCandidateTable(report.newCandidates));

  // 2. 要確認候補（二次報道・SNS直接確認待ち・公開保留）
  sections.push(`## 2. 要確認候補（一次確認待ち・公開データ未反映）`);
  if (report.needsVerificationCandidates.length > 0) {
    sections.push(
      `> [!WARNING]\n> 以下の候補は二次報道またはSNS投稿引用のため、\`src/data/publishedAutoNews.json\`（公開データ）には**含めていません**。運営者が本人公式SNS（Instagram/X）や一次出典を確認できた場合のみ公開データへ追記してください。\n`
    );
  }
  sections.push(renderCandidateTable(report.needsVerificationCandidates));

  // 3. 既存記事の更新候補（続報）
  sections.push(`## 3. 既存記事の更新候補（続報検出）`);
  sections.push(renderCandidateTable(report.updateCandidates));

  // 4. 公開用の下書き（確認済み新規候補の詳細）
  sections.push(`## 4. 公開用下書き詳細`);
  if (report.newCandidates.length === 0) {
    sections.push(`_今回、公開用下書き（\`publishedAutoNews.json\`）に追加された記事はありません。_\n`);
  } else {
    for (const c of report.newCandidates) {
      sections.push(`### ${escapeMd(c.title)}`);
      sections.push(`- **articleId**: \`${c.articleId}\``);
      sections.push(`- **カテゴリ**: \`${c.category}\``);
      sections.push(`- **発表日**: \`${c.publishedAt}\` ／ **放送・開催日**: \`${c.eventDate ?? "未定・記載なし"}\``);
      sections.push(`- **出典URL**: ${c.sourceUrl}`);
      sections.push(`- **検証根拠**: ${c.verificationNotes}`);
      sections.push(`- **概要下書き**: ${c.summary}\n`);
    }
  }

  // 5. 自動検証結果・ソース別取得結果
  sections.push(`## 5. 自動検証・取得ステータス`);
  const statusLines = [
    "| 取得元 | ステータス | 取得件数 | 抽出件数 | 詳細 |",
    "| :--- | :---: | :---: | :---: | :--- |",
  ];
  for (const s of report.sourceResults) {
    statusLines.push(
      `| ${escapeMd(s.sourceLabel)} | \`${s.status}\` | ${s.fetchedCount} | ${s.filteredCount} | ${escapeMd(s.message)} |`
    );
  }
  sections.push(statusLines.join("\n"));
  sections.push(
    `\n- **重複として自動除外**: ${report.skippedDuplicates.length} 件\n- **過去記事として自動除外**: ${report.skippedStaleCount} 件`
  );

  if (report.warnings.length > 0) {
    sections.push(
      `\n### 警告事項\n${report.warnings.map((w) => `- ⚠️ ${w}`).join("\n")}`
    );
  }

  // 6. 承認手順チェックリスト
  sections.push(`## 6. 運営者承認手順`);
  sections.push(
    `- [ ] 出典URLと事実関係（発表日・放送日・出演者）に誤りがないことを確認する\n- [ ] 不要な記事・表現修正が必要な場合は、このPRブランチ上の \`src/data/publishedAutoNews.json\` を編集する\n- [ ] 「要確認候補」を公開する場合は、一次出典（本人公式Instagram/X等）を確認したうえで \`src/data/publishedAutoNews.json\` に追記する\n- [ ] 問題なければ **Merge pull request** を押す（Vercel Production へ自動デプロイされます）`
  );

  return sections.join("\n\n");
}
