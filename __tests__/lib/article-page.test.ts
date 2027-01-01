jest.mock("@/lib/prisma", () => ({
  prisma: { article: { findMany: jest.fn(), count: jest.fn(), aggregate: jest.fn() } },
}));

import { findArticlePage, toPage } from "@/lib/articles";
import { prisma } from "@/lib/prisma";

const findMany = prisma.article.findMany as jest.Mock;
const count = prisma.article.count as jest.Mock;
const aggregate = prisma.article.aggregate as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  findMany.mockResolvedValue([]);
  aggregate.mockResolvedValue({ _max: { lastSeenAt: null } });
});

test("page は1以上の整数だけを受け付ける", () => {
  expect(toPage("3")).toBe(3);
  for (const value of [undefined, "", "0", "-1", "1.5", "abc", ["2"]]) {
    expect(toPage(value)).toBe(1);
  }
});

test("50件ずつ読み、並び順は id まで指定する", async () => {
  count.mockResolvedValue(120);

  const result = await findArticlePage({ genre: "vuln" }, 2);

  expect(result).toMatchObject({ total: 120, page: 2, totalPages: 3 });
  expect(findMany.mock.calls[0][0]).toMatchObject({
    where: { sourceType: { in: ["JPCERT", "IPA", "CISA_KEV"] } },
    orderBy: [{ sortAt: "desc" }, { id: "desc" }],
    skip: 50,
    take: 50,
  });
});

test("大きすぎるページ番号は最後のページにする", async () => {
  count.mockResolvedValue(51);

  const result = await findArticlePage({ genre: "general" }, 99);

  expect(result.page).toBe(2);
  expect(findMany.mock.calls[0][0]).toMatchObject({ skip: 50 });
});

test("0件でも1ページとして扱う", async () => {
  count.mockResolvedValue(0);

  const result = await findArticlePage({}, 3);

  expect(result).toMatchObject({ page: 1, totalPages: 1, articles: [] });
});

test("最新の確認日時の3日前より古い GitHub の未読を、一覧と件数の両方から除く", async () => {
  aggregate.mockResolvedValue({
    _max: { lastSeenAt: new Date("2026-12-31T21:00:00Z") },
  });
  count.mockResolvedValue(1);

  await findArticlePage({ genre: "general", status: "unread" }, 1);

  const where = {
    sourceType: { in: ["ZENN", "QIITA", "GITHUB_TRENDING", "HACKER_NEWS"] },
    isRead: false,
    AND: [
      {
        NOT: {
          sourceType: "GITHUB_TRENDING",
          lastSeenAt: { lt: new Date("2026-12-28T21:00:00Z") },
          isRead: false,
          isFavorite: false,
        },
      },
    ],
  };
  expect(aggregate).toHaveBeenCalledWith({
    where: { sourceType: "GITHUB_TRENDING" },
    _max: { lastSeenAt: true },
  });
  expect(count.mock.calls[0][0]).toEqual({ where });
  expect(findMany.mock.calls[0][0].where).toEqual(where);
});

test("GitHub の記事がなければ、鮮度の条件を付けない", async () => {
  count.mockResolvedValue(0);

  await findArticlePage({ genre: "general" }, 1);

  expect(count.mock.calls[0][0].where).not.toHaveProperty("AND");
});

const kevHidden = {
    sourceType: "CISA_KEV",
    watchTerms: { isEmpty: true },
    NOT: { tags: { has: "ランサムウェア悪用" } },
    isRead: false,
    isFavorite: false,
  };

test("関係しない KEV を除き、kev=all と KEV 以外のソースでは除かない", async () => {
  count.mockResolvedValue(0);
  const whereFor = async (filter: Parameters<typeof findArticlePage>[0]) => {
    count.mockClear();
    await findArticlePage(filter, 1);
    return count.mock.calls[0][0].where;
  };

  expect((await whereFor({ genre: "vuln" })).AND).toEqual([{ NOT: kevHidden }]);
  expect((await whereFor({})).AND).toEqual([{ NOT: kevHidden }]);
  expect(await whereFor({ genre: "vuln", kev: "all" })).not.toHaveProperty("AND");
  expect(await whereFor({ genre: "vuln", source: "IPA" })).not.toHaveProperty("AND");
});

describe("脆弱性ジャンルの先頭固定", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2027-01-08T00:00:00Z") });
  });
  afterEach(() => jest.useRealTimers());

  const pinned = {
    watchTerms: { isEmpty: false },
    sortAt: { gte: new Date("2027-01-01T00:00:00Z") },
  };
  /** 固定分の件数だけを pinnedCount にする。 */
  const counts = (total: number, pinnedCount: number) =>
    count.mockImplementation(async ({ where }) =>
      JSON.stringify(where.AND.at(-1)) === JSON.stringify(pinned)
        ? pinnedCount
        : total
    );
  const queries = () =>
    findMany.mock.calls.map(([q]) => ({
      last: q.where.AND.at(-1),
      skip: q.skip,
      take: q.take,
    }));

  test("固定分の後に、残りを続ける", async () => {
    counts(120, 3);
    findMany.mockResolvedValueOnce([
      { id: "a", sourceType: "JPCERT" },
      { id: "b", sourceType: "JPCERT" },
      { id: "c", sourceType: "JPCERT" },
    ]);

    await findArticlePage({ genre: "vuln" }, 1);

    expect(queries()).toEqual([
      { last: pinned, skip: 0, take: 50 },
      { last: { NOT: pinned }, skip: 0, take: 47 },
    ]);
  });

  test("固定分がページをまたぐときは、続きから読む", async () => {
    counts(200, 60);
    findMany.mockResolvedValueOnce(
      Array.from({ length: 10 }, (_, i) => ({ id: `${i}`, sourceType: "IPA" }))
    );

    await findArticlePage({ genre: "vuln" }, 2);

    expect(queries()).toEqual([
      { last: pinned, skip: 50, take: 50 },
      { last: { NOT: pinned }, skip: 0, take: 40 },
    ]);
  });

  test("固定分より後のページは、残りだけを読む", async () => {
    counts(200, 3);

    await findArticlePage({ genre: "vuln" }, 2);

    expect(queries()).toEqual([{ last: { NOT: pinned }, skip: 47, take: 50 }]);
  });
});
