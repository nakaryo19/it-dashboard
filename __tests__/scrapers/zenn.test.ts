import { scrapeZenn } from "@/lib/scrapers/zenn";

const item = (slug: string, liked: number) => ({
  title: slug,
  path: `/user/articles/${slug}`,
  published_at: "2026-12-14T09:00:00+09:00",
  liked_count: liked,
});

function mockFetchJson(data: unknown) {
  return jest.spyOn(global, "fetch").mockResolvedValueOnce(
    new Response(JSON.stringify(data), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  );
}

function mockFetchError(status: number) {
  return jest.spyOn(global, "fetch").mockResolvedValueOnce(
    new Response(null, { status })
  );
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("scrapeZenn（一般）", () => {
  test("正常系: トレンド順の API から、いいね3以上の記事だけを返す", async () => {
    mockFetchJson({
      articles: [item("popular", 120), item("border", 3), item("fresh", 2)],
    });

    const articles = await scrapeZenn();

    expect(articles.map((a) => a.title)).toEqual(["popular", "border"]);
    expect(articles[0]).toEqual({
      sourceType: "ZENN",
      title: "popular",
      url: "https://zenn.dev/user/articles/popular",
      publishedAt: new Date("2026-12-14T00:00:00Z"),
      tags: [],
      score: { value: 120, unit: "LIKES" },
    });
  });

  test("正常系: order を指定せず、トップのトレンドと同じ並びで50件取る", async () => {
    const fetchSpy = mockFetchJson({ articles: [] });

    await scrapeZenn();

    const url = new URL(String(fetchSpy.mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe("https://zenn.dev/api/articles");
    expect(url.searchParams.get("count")).toBe("50");
    expect(url.searchParams.has("order")).toBe(false);
    expect(url.searchParams.has("topicname")).toBe(false);
  });

  test("正常系: 評価の足りない記事しかなければ空配列を返す", async () => {
    mockFetchJson({ articles: [item("a", 0), item("b", 2)] });

    expect(await scrapeZenn()).toEqual([]);
  });

  test("異常系: fetch が HTTP エラーを返した場合はエラーをスローする", async () => {
    mockFetchError(500);

    await expect(scrapeZenn()).rejects.toThrow("Zenn(トレンド) API error: 500");
  });
});
