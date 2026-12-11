import type { CollectorRunReport, NewsCandidate } from "./types";

const SITE_BASE_URL = "https://shokoblog.vercel.app";

function escapeMd(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function getPublishedPageUrls(category: string): string {
  if (category === "YouTube") {
    return `${SITE_BASE_URL}/youtube`;
  }
  if (
    category === "ニュース" ||
    category === "公式情報" ||
    category === "テレビ・ラジオ"
  ) {
    return `${SITE_BASE_URL}/news , ${SITE_BASE_URL}/articles`;
  }
  return `${SITE_BASE_URL}/articles`;
}

function renderCandidateTable(
  candidates: NewsCandidate[],
  showPublicUrl = false
): string {
  if (candidates.length === 0) {
    return "_該当なし_\n";
  }

  const header = showPublicUrl
    ? "| 区分 | 関連度 | 発表日 | 放送/開催日 | タイトル | 公開先URL | 出典 |"
    : "| 区分 | 関連度 | 発表日 | 放送/開催日 | タイトル | 検証状態 | 出典 |";
  const sep = showPublicUrl
    ? "| :--- | :---: | :---: | :---: | :--- | :--- | :--- |"
    : "| :--- | :---: | :---: | :---: | :--- | :---: | :--- |";

  const lines = [header, sep];

  for (const c of candidates) {
    const kindLabel =
      c.reviewStatus === "auto_published"
        ? "自動公開"
        : c.reviewStatus === "update_candidate"
          ? `続報保留 (${c.duplicateOf ?? "-"})`
          : c.verificationStatus === "verified"
            ? "次回繰り越し"
            : "要確認（保留）";

    if (showPublicUrl) {
      lines.push(
        `| ${kindLabel} | ${c.relevanceScore} | ${c.publishedAt} | ${c.eventDate ?? "-"} | ${escapeMd(c.title)} | ${getPublishedPageUrls(c.category)} | [${escapeMd(c.sourceName)}](${c.sourceUrl}) |`
      );
    } else {
      lines.push(
        `| ${kindLabel} | ${c.relevanceScore} | ${c.publishedAt} | ${c.eventDate ?? "-"} | ${escapeMd(c.title)} | \`${c.verificationStatus}\` | [${escapeMd(c.sourceName)}](${c.sourceUrl}) |`
      );
    }
  }

  return `${lines.join("\n")}\n`;
}

export function buildPrTitle(report: CollectorRunReport): string {
  return `chore(news): 自動公開・収集レポート (${report.runDateJst} / 公開${report.autoPublishedCandidates.length}・保留${report.needsVerificationCandidates.length + report.updateCandidates.length})`;
}

export function buildPrBody(report: CollectorRunReport): string {
  const sections: string[] = [];

  sections.push(`# しょこらの部屋｜ニュース自動収集・自動公開 実行ログ`);
  sections.push(
    [
      `- **実行日時（JST）**: \`${report.runAtJst}\``,
      `- **モード**: \`${report.dryRun ? "DRY RUN（本番反映なし）" : report.autoPublishEnabled ? "AUTO PUBLISH（全テスト通過後に自動公開）" : "STOPPED（自動公開停止スイッチ有効）"}\``,
      `- **1回あたりの公開上限**: 最大 \`${report.maxPublishPerRun}\` 件`,
      `- **サイトURL**: ${SITE_BASE_URL}/`,
    ].join("\n")
  );

  if (report.abortedReason) {
    sections.push(
      `> [!CAUTION]\n> **異常検知または安全停止により自動公開を中止しました**: ${report.abortedReason}`
    );
  }

  // 1. 今回自動公開した記事（またはドライラン時の公開予定記事）
  const publishHeading = report.dryRun
    ? "## 1. 自動公開対象（DRY RUN のため未反映）"
    : "## 1. 本番自動公開した記事";
  sections.push(publishHeading);
  sections.push(renderCandidateTable(report.autoPublishedCandidates, true));

  if (report.autoPublishedCandidates.length > 0) {
    for (const c of report.autoPublishedCandidates) {
      sections.push(`### ${escapeMd(c.title)}`);
      sections.push(`- **articleId**: \`${c.articleId}\``);
      sections.push(`- **公開URL**: ${getPublishedPageUrls(c.category)} （トップ: ${SITE_BASE_URL}/）`);
      sections.push(`- **発表日**: \`${c.publishedAt}\` ／ **放送・発売・開催日**: \`${c.eventDate ?? "記載なし"}\``);
      sections.push(`- **出典URL**: ${c.sourceUrl}`);
      sections.push(`- **検証根拠**: ${c.verificationNotes}`);
      sections.push(`- **公開概要**: ${c.summary}\n`);
    }
  }

  // 2. 1日上限による次回繰り越し
  if (report.deferredByLimitCandidates.length > 0) {
    sections.push(`## 2. 1日上限超過による次回繰り越し（翌朝8:00に自動処理）`);
    sections.push(renderCandidateTable(report.deferredByLimitCandidates, false));
  }

  // 3. 公開保留（要確認：GoogleニュースRSS・SNS未確認・出典未直接確認）
  sections.push(`## 3. 公開保留台帳への追加（要確認・本番未公開）`);
  sections.push(renderCandidateTable(report.needsVerificationCandidates, false));

  // 4. 既存記事の続報・更新候補（自動上書きせず保留）
  sections.push(`## 4. 既存記事の続報候補（自動上書きせず保留）`);
  sections.push(renderCandidateTable(report.updateCandidates, false));

  // 5. 取得ソース別ステータス
  sections.push(`## 5. 取得ソース別ステータス・重複除外`);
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
    `\n- **重複として自動除外**: ${report.skippedDuplicates.length} 件\n- **期間外（過去記事等）として除外**: ${report.skippedStaleCount} 件`
  );

  if (report.warnings.length > 0) {
    sections.push(
      `\n### 警告事項\n${report.warnings.map((w) => `- ⚠️ ${w}`).join("\n")}`
    );
  }

  return sections.join("\n\n");
}
