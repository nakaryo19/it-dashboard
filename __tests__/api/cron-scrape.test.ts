import { GET } from "@/app/api/cron/scrape/route";
import type { ScrapeResult } from "@/lib/scrapers";

jest.mock("@/lib/scrapers", () => ({ scrapeAll: jest.fn() }));
jest.mock("@/lib/prisma", () => ({
  prisma: {
    article: {
      upsert: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    scrapeRun: { create: jest.fn() },
  },
}));

import { scrapeAll } from "@/lib/scrapers";
import { prisma } from "@/lib/prisma";

const mockScrapeAll = scrapeAll as jest.MockedFunction<typeof scrapeAll>;
const mockUpsert = prisma.article.upsert as jest.Mock;
const mockUpdateMany = prisma.article.updateMany as jest.Mock;
const mockCreateRun = prisma.scrapeRun.create as jest.Mock;

const MOCK_ARTICLE = {
  sourceType: "ZENN" as const,
  title: "テスト記事",
  url: "https://zenn.dev/test",
  publishedAt: new Date("2026-04-14"),
  tags: ["TypeScript"],
};

const request = (authorization?: string) =>
  new Request("http://localhost/api/cron/scrape", {
    headers: authorization ? { authorization } : {},
  });

const OLD_ENV = process.env;

beforeEach(() => {
  jest.clearAllMocks();
  process.env = { ...OLD_ENV, CRON_SECRET: "test-secret" };
  mockCreateRun.mockResolvedValue({});
  (prisma.article.findMany as jest.Mock).mockResolvedValue([]);
});

afterAll(() => {
  process.env = OLD_ENV;
});

describe("GET /api/cron/scrape: 認証", () => {
  test.each([
    ["Authorization がない", undefined],
    ["値が違う", "Bearer wrong"],
    ["Bearer がない", "test-secret"],
  ])("%s と 401 で、取得は実行されない", async (_name, header) => {
    const res = await GET(request(header));

    expect(res.status).toBe(401);
    expect(mockScrapeAll).not.toHaveBeenCalled();
  });

  test("CRON_SECRET が未設定なら、どんな値でも 401", async () => {
    delete process.env.CRON_SECRET;

    const res = await GET(request("Bearer undefined"));

    expect(res.status).toBe(401);
    expect(mockScrapeAll).not.toHaveBeenCalled();
  });
});

describe("GET /api/cron/scrape: 取得", () => {
  const authorized = () => request("Bearer test-secret");

  test("正常系: 件数と success を返し、結果を記録する", async () => {
    mockScrapeAll.mockResolvedValueOnce({
      success: ["ZENN"],
      failed: [],
      articles: [MOCK_ARTICLE],
    } as ScrapeResult);
    mockUpsert.mockResolvedValueOnce({});

    const res = await GET(authorized());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ success: ["ZENN"], failed: [], count: 1 });
    expect(mockCreateRun).toHaveBeenCalledWith({ data: body });
  });

  test("正常系: bodyText を持つ記事は create/update の両方に反映される", async () => {
    const withBody = {
      ...MOCK_ARTICLE,
      sourceType: "QIITA" as const,
      bodyText: "本文テキスト",
    };
    mockScrapeAll.mockResolvedValueOnce({
      success: ["QIITA"],
      failed: [],
      articles: [withBody],
    } as ScrapeResult);
    mockUpsert.mockResolvedValueOnce({});

    await GET(authorized());

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ bodyText: "本文テキスト" }),
        update: expect.objectContaining({ bodyText: "本文テキスト" }),
      })
    );
  });

  test("正常系: bodyText が無い記事は create で null、update では既存値を保持する", async () => {
    mockScrapeAll.mockResolvedValueOnce({
      success: ["ZENN"],
      failed: [],
      articles: [MOCK_ARTICLE],
    } as ScrapeResult);
    mockUpsert.mockResolvedValueOnce({});

    await GET(authorized());

    const arg = mockUpsert.mock.calls[0][0];
    expect(arg.create).toMatchObject({ bodyText: null });
    expect(arg.update).not.toHaveProperty("bodyText");
  });

  test("確認日時: 同じ回は同じ日時で、更新では firstSeenAt を変えない", async () => {
    mockScrapeAll.mockResolvedValueOnce({
      success: ["ZENN", "GITHUB_TRENDING"],
      failed: [],
      articles: [
        MOCK_ARTICLE,
        {
          ...MOCK_ARTICLE,
          sourceType: "GITHUB_TRENDING",
          url: "https://github.com/a/b",
          publishedAt: null,
        },
      ],
    } as ScrapeResult);
    mockUpsert.mockResolvedValue({});

    await GET(authorized());

    const [zenn, github] = mockUpsert.mock.calls.map((c) => c[0]);
    const now = zenn.create.lastSeenAt;
    expect(now).toBeInstanceOf(Date);
    expect(zenn.create).toMatchObject({
      firstSeenAt: now,
      sortAt: MOCK_ARTICLE.publishedAt,
    });
    expect(github.create).toMatchObject({
      firstSeenAt: now,
      lastSeenAt: now,
      sortAt: now,
    });
    expect(zenn.update).toMatchObject({
      lastSeenAt: now,
      sortAt: MOCK_ARTICLE.publishedAt,
    });
    expect(github.update).toMatchObject({ lastSeenAt: now });
    expect(github.update).not.toHaveProperty("sortAt");
    for (const { update } of [zenn, github]) {
      expect(update).not.toHaveProperty("firstSeenAt");
      expect(update).not.toHaveProperty("isRead");
      expect(update).not.toHaveProperty("isFavorite");
    }
  });

  test("脆弱性の全記事を判定し直し、変わった行だけ更新する", async () => {
    mockScrapeAll.mockResolvedValueOnce({
      success: [],
      failed: [],
      articles: [],
    } as ScrapeResult);
    const row = (id: string, title: string, watchTerms: string[]) => ({
      id,
      title,
      tags: [],
      watchTerms,
    });
    (prisma.article.findMany as jest.Mock).mockResolvedValueOnce([
      row("new", "PHPの脆弱性", []),
      row("same", "AWSの脆弱性", ["AWS"]),
      row("removed", "別の脆弱性", ["PHP"]),
    ]);

    await GET(authorized());

    expect(prisma.article.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sourceType: { in: ["JPCERT", "IPA", "CISA_KEV"] } },
      })
    );
    expect((prisma.article.update as jest.Mock).mock.calls).toEqual([
      [{ where: { id: "new" }, data: { watchTerms: ["PHP"] } }],
      [{ where: { id: "removed" }, data: { watchTerms: [] } }],
    ]);
  });

  test("AI・API連携の記事は、一般に保存済みなら分野へ移す", async () => {
    mockScrapeAll.mockResolvedValueOnce({
      success: ["AI_LLM", "ZENN"],
      failed: [],
      articles: [
        { ...MOCK_ARTICLE, sourceType: "AI_LLM", url: "https://zenn.dev/mcp" },
        MOCK_ARTICLE,
      ],
    } as ScrapeResult);
    mockUpsert.mockResolvedValue({});

    await GET(authorized());

    expect(mockUpdateMany).toHaveBeenCalledTimes(1);
    expect(mockUpdateMany).toHaveBeenCalledWith({
      where: {
        url: { in: ["https://zenn.dev/mcp"] },
        sourceType: {
          in: ["ZENN", "QIITA", "GITHUB_TRENDING", "HACKER_NEWS"],
        },
      },
      // 分野だけを変え、既読やお気に入りには触れない
      data: { sourceType: "AI_LLM" },
    });
  });

  test("全ソース失敗でも 200 で、失敗が記録される", async () => {
    mockScrapeAll.mockResolvedValueOnce({
      success: [],
      failed: [{ source: "ZENN", error: "Network error" }],
      articles: [],
    } as ScrapeResult);

    const res = await GET(authorized());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.count).toBe(0);
    expect(body.failed).toEqual([{ source: "ZENN", error: "Network error" }]);
    expect(mockUpsert).not.toHaveBeenCalled();
    expect(mockCreateRun).toHaveBeenCalledWith({ data: body });
  });

  test("結果の記録に失敗しても、取得は成功として返す", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    mockScrapeAll.mockResolvedValueOnce({
      success: [],
      failed: [],
      articles: [],
    } as ScrapeResult);
    mockCreateRun.mockRejectedValueOnce(new Error("db down"));

    const res = await GET(authorized());

    expect(res.status).toBe(200);
  });

  test("scrapeAll が例外をスローしたら 500", async () => {
    mockScrapeAll.mockRejectedValueOnce(new Error("Unexpected error"));

    const res = await GET(authorized());

    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("Unexpected error");
  });
});

describe("GET /api/cron/scrape: 保存の分割と失敗", () => {
  const authorized = () => request("Bearer test-secret");
  const scraped = (articles: object[]) =>
    mockScrapeAll.mockResolvedValueOnce({
      success: ["ZENN"],
      failed: [],
      articles,
    } as ScrapeResult);
  const many = (n: number, sourceType = "ZENN") =>
    Array.from({ length: n }, (_, i) => ({
      ...MOCK_ARTICLE,
      sourceType,
      url: `https://x.test/${sourceType}/${i}`,
    }));

  afterEach(() => mockUpsert.mockReset());

  test("同時に実行する保存は20件までで、全件を保存する", async () => {
    let running = 0;
    let peak = 0;
    mockUpsert.mockImplementation(async () => {
      peak = Math.max(peak, ++running);
      await new Promise((resolve) => setImmediate(resolve));
      running--;
    });
    scraped(many(45));

    const body = await (await GET(authorized())).json();

    expect(peak).toBe(20);
    expect(mockUpsert).toHaveBeenCalledTimes(45);
    expect(body.count).toBe(45);
  });

  test("一部の保存に失敗しても残りを保存し、情報源ごとに記録する", async () => {
    const broken = [
      "https://x.test/ZENN/1",
      "https://x.test/IPA/0",
      "https://x.test/IPA/2",
    ];
    mockUpsert.mockImplementation(async ({ where }) => {
      if (broken.includes(where.url)) throw new Error("invalid value");
    });
    scraped([...many(25), ...many(3, "IPA")]);

    const res = await GET(authorized());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mockUpsert).toHaveBeenCalledTimes(28);
    expect(body).toEqual({
      success: ["ZENN"],
      failed: [
        { source: "ZENN の保存（1件）", error: "invalid value" },
        { source: "IPA の保存（2件）", error: "invalid value" },
      ],
      count: 25,
    });
    expect(mockCreateRun).toHaveBeenCalledWith({ data: body });
  });

  test("全件の保存に失敗したら 500", async () => {
    mockUpsert.mockRejectedValue(new Error("db down"));
    scraped(many(3));

    const res = await GET(authorized());

    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("db down");
  });
});

describe("GET /api/cron/scrape: 評価値", () => {
  const save = async (extra: object) => {
    mockScrapeAll.mockResolvedValueOnce({
      success: ["ZENN"],
      failed: [],
      articles: [{ ...MOCK_ARTICLE, ...extra }],
    } as ScrapeResult);
    mockUpsert.mockResolvedValueOnce({});
    await GET(request("Bearer test-secret"));
    return mockUpsert.mock.calls[0][0];
  };

  test("値と単位を組で、新規と更新の両方に入れる", async () => {
    const arg = await save({ score: { value: 0, unit: "STOCKS" } });

    const columns = { sourceScore: 0, scoreUnit: "STOCKS" };
    expect(arg.create).toMatchObject(columns);
    expect(arg.update).toMatchObject(columns);
  });

  test("取れないときは更新に含めず、保存済みの値を残す", async () => {
    const arg = await save({});

    expect(arg.update).not.toHaveProperty("sourceScore");
    expect(arg.update).not.toHaveProperty("scoreUnit");
  });
});
