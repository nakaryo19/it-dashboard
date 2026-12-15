jest.mock("@/lib/prisma", () => ({
  prisma: { article: { findMany: jest.fn() } },
}));

import {
  buildWhere,
  findArticlesInOrder,
  findListArticles,
} from "@/lib/articles";
import { toListArticle } from "@/lib/article-view";
import { toGenre } from "@/lib/genres";
import { prisma } from "@/lib/prisma";

const mockFindMany = prisma.article.findMany as jest.MockedFunction<
  typeof prisma.article.findMany
>;

beforeEach(() => {
  jest.clearAllMocks();
});

describe("buildWhere", () => {
  test("条件なしなら空オブジェクト", () => {
    expect(buildWhere({})).toEqual({});
  });

  test("source は大文字化して sourceType になる", () => {
    expect(buildWhere({ source: "zenn" })).toEqual({ sourceType: "ZENN" });
  });

  test("未知の source は無視する", () => {
    expect(buildWhere({ source: "INVALID" })).toEqual({});
  });

  test.each([
    ["read", { isRead: true }],
    ["unread", { isRead: false }],
    ["favorite", { isFavorite: true }],
  ])("status=%s は %o になる", (status, expected) => {
    expect(buildWhere({ status })).toEqual(expected);
  });

  test("genre だけならそのジャンルの全ソースになる", () => {
    expect(buildWhere({ genre: "vuln" })).toEqual({
      sourceType: { in: ["JPCERT", "IPA", "CISA_KEV"] },
    });
  });

  test("ジャンルに属する source は指定どおりになる", () => {
    expect(buildWhere({ genre: "vuln", source: "cisa_kev" })).toEqual({
      sourceType: "CISA_KEV",
    });
  });

  test("ジャンルに属さない source は無視する", () => {
    expect(buildWhere({ genre: "general", source: "IPA" })).toEqual({
      sourceType: { in: ["ZENN", "QIITA", "GITHUB_TRENDING", "HACKER_NEWS"] },
    });
  });

  test("genre=ai は3分野になる", () => {
    expect(buildWhere({ genre: toGenre("ai") })).toEqual({
      sourceType: { in: ["AI_GATEWAY", "AI_LLM", "AI_DEVTOOLS"] },
    });
  });

  test("未知の genre は一般になる", () => {
    expect(toGenre("unknown")).toBe("general");
    expect(toGenre("toString")).toBe("general");
  });

  test("未知の status は無視する", () => {
    expect(buildWhere({ status: "archived" })).toEqual({});
  });
});

describe("findArticlesInOrder", () => {
  test("ID 配列の順序（類似度順）を維持する", async () => {
    mockFindMany.mockResolvedValueOnce([
      { id: "a" },
      { id: "b" },
      { id: "c" },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ] as any);

    const result = await findArticlesInOrder(["c", "a", "b"], {});

    expect(result.map((a) => a.id)).toEqual(["c", "a", "b"]);
  });

  test("フィルタで除外された記事は結果に含まれない", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce([{ id: "a" }] as any);

    const result = await findArticlesInOrder(["a", "b"], { source: "ZENN" });

    expect(result.map((r) => r.id)).toEqual(["a"]);
    expect(mockFindMany).toHaveBeenCalledWith({
      where: { sourceType: "ZENN", id: { in: ["a", "b"] } },
      omit: { bodyText: true },
    });
  });

  test("ID が空なら DB を引かない", async () => {
    expect(await findArticlesInOrder([], {})).toEqual([]);
    expect(mockFindMany).not.toHaveBeenCalled();
  });
});

describe("findListArticles", () => {
  test("本文を除いて取得し、説明文を表示するソースの分だけ足す", async () => {
    mockFindMany
      .mockResolvedValueOnce([
        { id: "q", sourceType: "QIITA" },
        { id: "g", sourceType: "GITHUB_TRENDING" },
        { id: "k", sourceType: "CISA_KEV" },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ] as any)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .mockResolvedValueOnce([{ id: "g", bodyText: "説明" }] as any);

    const result = await findListArticles({ where: {} });

    expect(result.map((a) => a.bodyText)).toEqual([null, "説明", null]);
    expect(mockFindMany).toHaveBeenNthCalledWith(1, {
      where: {},
      omit: { bodyText: true },
    });
    expect(mockFindMany).toHaveBeenNthCalledWith(2, {
      where: { id: { in: ["g", "k"] }, bodyText: { not: null } },
      select: { id: true, bodyText: true },
    });
  });

  test("対象のソースがなければ本文の取得はしない", async () => {
    mockFindMany.mockResolvedValueOnce([
      { id: "q", sourceType: "QIITA" },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ] as any);

    await findListArticles({ where: {} });

    expect(mockFindMany).toHaveBeenCalledTimes(1);
  });
});

describe("toListArticle", () => {
  test("Qiita の本文は落とし、CISA KEV の概要は残す", () => {
    expect(
      toListArticle({ sourceType: "QIITA", bodyText: "全文" }).bodyText
    ).toBeNull();
    expect(
      toListArticle({ sourceType: "CISA_KEV", bodyText: "概要" }).bodyText
    ).toBe("概要");
  });
});
