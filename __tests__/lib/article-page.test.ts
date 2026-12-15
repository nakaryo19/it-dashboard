jest.mock("@/lib/prisma", () => ({
  prisma: { article: { findMany: jest.fn(), count: jest.fn() } },
}));

import { findArticlePage, toPage } from "@/lib/articles";
import { prisma } from "@/lib/prisma";

const findMany = prisma.article.findMany as jest.Mock;
const count = prisma.article.count as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  findMany.mockResolvedValue([]);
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
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }, { id: "desc" }],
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
