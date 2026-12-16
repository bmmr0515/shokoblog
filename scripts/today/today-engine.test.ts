import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { LinkItem } from "../../src/types/blog";
import { INITIAL_LINK_ITEMS } from "../../src/data/mockData";
import {
  buildTodayDashboardData,
  classifyAppearanceScope,
  extractScheduleDatesFromItem,
  getDeadlineStatus,
  getJstDateParts,
  isSafeHttpUrl,
} from "../../src/lib/todayEngine";

function makeItem(overrides: Partial<LinkItem>): LinkItem {
  return {
    id: overrides.id || "test-item",
    title: overrides.title || "テスト記事",
    sourceName: overrides.sourceName || "＝LOVE Official",
    sourceURL:
      overrides.sourceURL !== undefined
        ? overrides.sourceURL
        : "https://equal-love.jp/news/detail/99999",
    publishedDate: overrides.publishedDate || "2026-12-10",
    year: overrides.year ?? 2026,
    category: overrides.category || "テレビ・ラジオ",
    tags: overrides.tags || ["＝LOVE", "瀧脇笙古"],
    description: overrides.description || "テスト説明文",
    thumbnailURL: overrides.thumbnailURL || "/images/logo.png",
    contentType: overrides.contentType || "tv",
    verified: overrides.verified ?? true,
    lastCheckedAt: overrides.lastCheckedAt || "2026-12-16T09:00:00+09:00",
    ...overrides,
  };
}

describe("しょこらTODAY 抽出エンジン 自動テスト", () => {
  it("1. 今日の情報だけがTODAYに表示される & 2. 未来の予定が日付順に表示される & 3. 過去のイベントがUP NEXTに残らない", () => {
    const items: LinkItem[] = [
      makeItem({
        id: "past-event",
        title: "過去番組 ※瀧脇笙古",
        sourceURL: "https://equal-love.jp/news/detail/10001",
        publishedDate: "2026-12-01",
        description: "放送・開催日: 2026-12-15（19:00〜20:00）／出演: 瀧脇笙古。",
      }),
      makeItem({
        id: "today-event",
        title: "当日番組 ※瀧脇笙古",
        sourceURL: "https://equal-love.jp/news/detail/10002",
        publishedDate: "2026-12-05",
        description: "放送・開催日: 2026-12-16（21:00〜22:00）／出演: 瀧脇笙古。",
      }),
      makeItem({
        id: "future-event-2",
        title: "未来番組B ※＝LOVE",
        sourceURL: "https://equal-love.jp/news/detail/10003",
        publishedDate: "2026-12-10",
        description: "放送・開催日: 2026-12-28（18:00〜21:00）／出演: ＝LOVE。",
      }),
      makeItem({
        id: "future-event-1",
        title: "未来番組A ※瀧脇笙古",
        sourceURL: "https://equal-love.jp/news/detail/10004",
        publishedDate: "2026-12-11",
        description: "放送・開催日: 2026-12-20（20:00〜21:00）／出演: 瀧脇笙古。",
      }),
      makeItem({
        id: "future-event-1-dup",
        title: "未来番組A ※瀧脇笙古",
        sourceURL: "https://equal-love.jp/news/detail/10004",
        publishedDate: "2026-12-11",
        description: "放送・開催日: 2026-12-20（20:00〜21:00）／出演: 瀧脇笙古。",
      }),
    ];

    const now = new Date("2026-12-16T12:00:00+09:00");
    const res = buildTodayDashboardData(items, now);

    assert.equal(res.todayEvents.length, 1);
    assert.equal(res.todayEvents[0].id, "today-event");

    assert.equal(res.upNextEvents.length, 2);
    assert.deepEqual(
      res.upNextEvents.map((e) => e.id),
      ["future-event-1", "future-event-2"]
    );
    assert.ok(!res.upNextEvents.some((e) => e.id === "past-event"));
  });

  it("4. 申込締切を過ぎた募集が受付中にならない（deadlineAt分離判定）", () => {
    const item = makeItem({
      id: "ticket-deadline",
      title: "ドーム公演FC先行",
      publishedDate: "2026-12-05",
      description:
        "2027年2月24日（水）・25日（木）開催。FC抽選先行は2026年12月13日（日）23:59まで受付中。",
    });

    const schedule = extractScheduleDatesFromItem(item);
    assert.equal(schedule.deadlineAt, "2026-12-13T23:59:59+09:00");
    assert.equal(
      getDeadlineStatus(schedule.deadlineAt, new Date("2026-12-13T23:00:00+09:00")),
      "open"
    );
    assert.equal(
      getDeadlineStatus(schedule.deadlineAt, new Date("2026-12-14T00:00:00+09:00")),
      "closed"
    );
  });

  it("5. 公開日と開催日を混同しない & 7. 日時不明のニュースを予定として扱わない", () => {
    const newsWithoutEventDate = makeItem({
      id: "goods-release-no-event-date",
      title: "生写真セット発売のお知らせ",
      publishedDate: "2026-12-16",
      category: "公式情報",
      contentType: "official",
      description: "＝LOVE公式サイト発表（2026-12-16）。詳細は公式出典ページをご確認ください。",
    });

    const res = buildTodayDashboardData(
      [newsWithoutEventDate],
      new Date("2026-12-16T10:00:00+09:00")
    );
    assert.equal(res.todayEvents.length, 0);
    assert.equal(res.upNextEvents.length, 0);
    assert.equal(res.latestNews.length, 1);
  });

  it("6. 本人出演とグループ出演を正しく区別する", () => {
    const soloItem = makeItem({
      title: "【出演情報】テレビ朝日系「くりぃむクイズ ミラクル9」※音嶋莉沙、瀧脇笙古",
      description: "出演: 音嶋莉沙、瀧脇笙古。",
    });
    const groupItem = makeItem({
      title: "【出演情報】TBS系「第68回 輝く！日本レコード大賞」※＝LOVE",
      description: "出演: ＝LOVE。",
    });

    assert.equal(classifyAppearanceScope(soloItem).scope, "solo");
    assert.equal(classifyAppearanceScope(groupItem).scope, "group");
  });

  it("8. ON THIS DAYの日付が正確である & 9. 該当記録のない日でも正常に代替表示（この時期の活動記録）される", () => {
    // 2026-12-16 は実データに 2023-12-16 が存在 -> exact
    const dec16 = buildTodayDashboardData(
      INITIAL_LINK_ITEMS,
      new Date("2026-12-16T12:00:00+09:00")
    );
    assert.equal(dec16.onThisDay.mode, "exact");
    assert.ok(dec16.onThisDay.items.every((i) => i.publishedAt?.endsWith("-12-16")));

    // 該当月日がない場合は nearby または empty として誤認させない
    const synthetic = [
      makeItem({
        id: "past-feb",
        publishedDate: "2023-02-10",
        year: 2023,
        title: "2月の過去記録",
      }),
    ];
    const feb28 = buildTodayDashboardData(
      synthetic,
      new Date("2026-02-28T12:00:00+09:00")
    );
    assert.equal(feb28.onThisDay.mode, "nearby");
    assert.ok(feb28.onThisDay.sectionLabel.includes("この時期"));
  });

  it("10. 公式出典のURLが有効である（不正URLを除外） & 11. 0件・1件・大量データで壊れない", () => {
    assert.equal(isSafeHttpUrl("https://equal-love.jp/news/detail/12530"), true);
    assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
    assert.equal(isSafeHttpUrl(null), false);

    // 0件
    const emptyRes = buildTodayDashboardData([], new Date("2026-12-16T12:00:00+09:00"));
    assert.equal(emptyRes.todayEvents.length, 0);
    assert.equal(emptyRes.upNextEvents.length, 0);
    assert.equal(emptyRes.latestNews.length, 0);
    assert.equal(emptyRes.onThisDay.mode, "empty");
    assert.equal(emptyRes.discoverItems.length, 0);

    // 大量データ（200件）でも上限5件・3件が守られる
    const bulk: LinkItem[] = Array.from({ length: 200 }, (_, i) =>
      makeItem({
        id: `bulk-${i}`,
        title: `大量テスト番組 ${i} ※＝LOVE`,
        sourceURL: `https://equal-love.jp/news/detail/${10000 + i}`,
        publishedDate: "2026-12-10",
        description: `放送・開催日: 2027-01-${String((i % 28) + 1).padStart(2, "0")}（19:00〜20:00）／出演: ＝LOVE。`,
      })
    );
    const bulkRes = buildTodayDashboardData(bulk, new Date("2026-12-16T12:00:00+09:00"));
    assert.equal(bulkRes.upNextEvents.length, 5);
    assert.equal(bulkRes.latestNews.length, 5);
    assert.ok(bulkRes.discoverItems.length <= 3);
  });

  it("12. 日付境界テスト（JST日付またぎ・月末・年末年始・うるう日 2028-02-29）", () => {
    // UTCでは12/16 14:59だがJSTでは12/16 23:59、1分後にJST 12/17 00:00
    const beforeMidnight = getJstDateParts(new Date("2026-12-16T14:59:59Z"));
    const afterMidnight = getJstDateParts(new Date("2026-12-16T15:00:00Z"));
    assert.equal(beforeMidnight.dateKey, "2026-12-16");
    assert.equal(afterMidnight.dateKey, "2026-12-17");

    // 年末年始（2026-12-31 23:59:59 JST -> 2027-01-01 00:00:00 JST）
    const nye = getJstDateParts(new Date("2026-12-31T23:59:59+09:00"));
    const newYear = getJstDateParts(new Date("2027-01-01T00:00:00+09:00"));
    assert.equal(nye.dateKey, "2026-12-31");
    assert.equal(newYear.dateKey, "2027-01-01");

    // 月末（2026-01-31 -> 2026-02-01、2026-02-28 -> 2026-03-01）
    assert.equal(getJstDateParts(new Date("2026-01-31T23:59:59+09:00")).dateKey, "2026-01-31");
    assert.equal(getJstDateParts(new Date("2026-02-28T23:59:59+09:00")).dateKey, "2026-02-28");

    // うるう日（2028-02-29）
    const leapDay = getJstDateParts(new Date("2028-02-29T12:00:00+09:00"));
    assert.equal(leapDay.dateKey, "2028-02-29");
    assert.equal(leapDay.monthDayKey, "02-29");
    const leapRes = buildTodayDashboardData(
      INITIAL_LINK_ITEMS,
      new Date("2028-02-29T12:00:00+09:00")
    );
    assert.equal(leapRes.jstDateKey, "2028-02-29");

    // 決定論的ローテーション：同日なら何度呼んでも一致、翌日になるとローテーション
    const d1a = buildTodayDashboardData(INITIAL_LINK_ITEMS, new Date("2026-12-16T08:00:00+09:00"));
    const d1b = buildTodayDashboardData(INITIAL_LINK_ITEMS, new Date("2026-12-16T22:00:00+09:00"));
    assert.deepEqual(
      d1a.discoverItems.map((x) => x.id),
      d1b.discoverItems.map((x) => x.id)
    );
  });
});
