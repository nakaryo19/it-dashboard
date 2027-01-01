import { GET } from "@/app/api/articles/route";
import { NextRequest } from "next/server";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    article: {
      findMany: jest.fn(),
      aggregate: jest.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";

const mockFindMany = prisma.article.findMany as jest.MockedFunction<
  typeof prisma.article.findMany
>;

const MOCK_ARTICLES = [
  {
    id: "1",
    sourceType: "ZENN",
    title: "記事1",
    url: "https://zenn.dev/1",
    publishedAt: new Date("2026-04-14"),
    tags: ["TypeScript"],
    isRead: false,
    isFavorite: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "2",
    sourceType: "QIITA",
    title: "記事2",
    url: "https://qiita.com/2",
    publishedAt: new Date("2026-04-13"),
    tags: [],
    isRead: true,
    isFavorite: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const mockAggregate = prisma.article.aggregate as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockAggregate.mockResolvedValue({ _max: { lastSeenAt: null } });
});

function makeRequest(queryString = "") {
  return new NextRequest(`http://localhost:3000/api/articles${queryString}`);
}

describe("GET /api/articles", () => {
  test("並び順と鮮度の条件は一覧と同じ", async () => {
    mockAggregate.mockResolvedValue({
      _max: { lastSeenAt: new Date("2026-12-31T21:00:00Z") },
    });
    mockFindMany.mockResolvedValueOnce([]);

    await GET(makeRequest());

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ sortAt: "desc" }, { id: "desc" }],
        where: {
          AND: [
            {
              NOT: expect.objectContaining({
                sourceType: "GITHUB_TRENDING",
                lastSeenAt: { lt: new Date("2026-12-28T21:00:00Z") },
              }),
            },
            { NOT: expect.objectContaining({ sourceType: "CISA_KEV" }) },
          ],
        },
      })
    );
  });

  test("正常系: クエリなしで全記事を返す", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce(MOCK_ARTICLES as any);

    const res = await GET(makeRequest("?kev=all"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toHaveLength(2);
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} })
    );
  });

  test("正常系: ?source=ZENN で sourceType フィルターが DB クエリに反映される", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce([MOCK_ARTICLES[0]] as any);

    const res = await GET(makeRequest("?source=ZENN"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toHaveLength(1);
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { sourceType: "ZENN" } })
    );
  });

  test("正常系: ?status=unread で isRead:false フィルターが反映される", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce([MOCK_ARTICLES[0]] as any);

    await GET(makeRequest("?status=unread&kev=all"));

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isRead: false } })
    );
  });

  test("正常系: ?status=read で isRead:true フィルターが反映される", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce([MOCK_ARTICLES[1]] as any);

    await GET(makeRequest("?status=read&kev=all"));

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isRead: true } })
    );
  });

  test("正常系: ?status=favorite で isFavorite:true フィルターが反映される", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce([MOCK_ARTICLES[1]] as any);

    await GET(makeRequest("?status=favorite&kev=all"));

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isFavorite: true } })
    );
  });

  test("正常系: 不正な source 値はフィルターに反映されない", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce(MOCK_ARTICLES as any);

    await GET(makeRequest("?source=INVALID&kev=all"));

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} })
    );
  });
});

describe("GET /api/articles: since と limit", () => {
  const query = () => mockFindMany.mock.calls[0][0]!;

  beforeEach(() => {
    mockFindMany.mockResolvedValue([]);
  });
  afterEach(() => mockFindMany.mockReset());

  test("since は最初の確認日時で絞り、他の条件と併用する", async () => {
    await GET(
      makeRequest("?source=ZENN&status=unread&since=2027-01-01T00:00:00Z")
    );

    expect(query().where).toEqual({
      sourceType: "ZENN",
      isRead: false,
      firstSeenAt: { gte: new Date("2027-01-01T00:00:00Z") },
    });
  });

  test.each(["%2B", "+"])("日本時間の + を %s と書いても同じ日時になる", async (plus) => {
    await GET(makeRequest(`?since=2027-01-01T06:00:00${plus}09:00`));

    expect(query().where).toMatchObject({
      firstSeenAt: { gte: new Date("2026-12-31T21:00:00Z") },
    });
  });

  test.each([
    "since=",
    "since=yesterday",
    "since=2027-01-01",
    "since=2027-01-01T00:00:00",
    "since=2027-13-01T00:00:00Z",
    "limit=",
    "limit=0",
    "limit=-1",
    "limit=1.5",
    "limit=abc",
  ])("%s は 400 で、記事を読まない", async (params) => {
    const res = await GET(makeRequest(`?${params}`));

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBeTruthy();
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  test.each([
    ["?limit=50", 50],
    ["?limit=1000", 100],
    ["", undefined],
  ])("%s の取得件数は %s", async (params, take) => {
    await GET(makeRequest(params));

    expect(query().take).toBe(take);
  });

  test("決まった項目だけを読む", async () => {
    await GET(makeRequest());

    expect(Object.keys(query().select!).sort()).toEqual(
      [
        "id", "sourceType", "title", "url",
        "publishedAt", "tags", "isRead", "isFavorite",
      ].sort()
    );
  });

  test("脆弱性は、先頭固定と残りを合わせて limit 件にする", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce([{ id: "a" }, { id: "b" }] as any);

    await GET(makeRequest("?genre=vuln&limit=5"));

    expect(mockFindMany.mock.calls.map(([q]) => q!.take)).toEqual([5, 3]);
  });

  test("先頭固定だけで limit に達したら、残りは読まない", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockFindMany.mockResolvedValueOnce([{ id: "a" }, { id: "b" }] as any);

    await GET(makeRequest("?genre=vuln&limit=2"));

    expect(mockFindMany).toHaveBeenCalledTimes(1);
  });
});
