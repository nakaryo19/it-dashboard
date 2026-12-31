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

  const result = await findArticlePage({}, 99);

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

  await findArticlePage({ status: "unread" }, 1);

  const where = {
    isRead: false,
    NOT: {
      sourceType: "GITHUB_TRENDING",
      lastSeenAt: { lt: new Date("2026-12-28T21:00:00Z") },
      isRead: false,
      isFavorite: false,
    },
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

  await findArticlePage({}, 1);

  expect(count.mock.calls[0][0]).toEqual({ where: {} });
});
