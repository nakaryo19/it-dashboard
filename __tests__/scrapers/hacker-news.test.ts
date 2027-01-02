import { scrapeHackerNews } from "@/lib/scrapers/hacker-news";

const MOCK_IDS = [1, 2, 3];

const MOCK_ITEMS: Record<number, object> = {
  1: {
    id: 1,
    type: "story",
    title: "Show HN: A new JavaScript runtime",
    url: "https://example.com/js-runtime",
    time: 1744610400, // 2026-04-14T09:00:00Z
    score: 200,
  },
  2: {
    id: 2,
    type: "story",
    title: "Ask HN: Best practices for TypeScript?",
    // url なし（Ask HN など）
    time: 1744610000,
    score: 150,
  },
  3: {
    id: 3,
    type: "story",
    title: "Introducing Rust 2.0",
    url: "https://blog.rust-lang.org/rust-2.0",
    time: 1744609000,
    score: 300,
  },
};

function setupFetchMock() {
  return jest.spyOn(global, "fetch").mockImplementation(async (input) => {
    const url = input.toString();

    if (url.includes("topstories.json")) {
      return new Response(JSON.stringify(MOCK_IDS), { status: 200 });
    }

    const idMatch = url.match(/item\/(\d+)\.json/);
    if (idMatch) {
      const id = Number(idMatch[1]);
      const item = MOCK_ITEMS[id];
      if (item) {
        return new Response(JSON.stringify(item), { status: 200 });
      }
    }

    return new Response(null, { status: 404 });
  });
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("scrapeHackerNews", () => {
  test("正常系: Firebase API からストーリーをパースして返す", async () => {
    setupFetchMock();

    const articles = await scrapeHackerNews();

    // url を持つ story のみ（id 1, 3）
    expect(articles).toHaveLength(2);
    expect(articles[0]).toMatchObject({
      sourceType: "HACKER_NEWS",
      title: "Show HN: A new JavaScript runtime",
      url: "https://example.com/js-runtime",
      tags: [],
    });
    expect(articles[0].publishedAt).toBeInstanceOf(Date);
  });

  test("正常系: url を持たない記事は除外される", async () => {
    setupFetchMock();

    const articles = await scrapeHackerNews();
    const askHN = articles.find((a) =>
      a.title.includes("Ask HN")
    );

    expect(askHN).toBeUndefined();
  });

  test("正常系: publishedAt が Unix タイムスタンプから Date に変換される", async () => {
    setupFetchMock();

    const articles = await scrapeHackerNews();
    const expected = new Date(1744610400 * 1000);

    expect(articles[0].publishedAt?.getTime()).toBe(expected.getTime());
  });

  test("異常系: topstories 取得が HTTP エラーの場合はスローする", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 500 }));

    await expect(scrapeHackerNews()).rejects.toThrow(
      "HN topstories error: 500"
    );
  });
});

describe("scrapeHackerNews: 個別の記事の失敗", () => {
  const story = (id: number, url?: string) =>
    Response.json({ id, type: "story", title: `story ${id}`, url, time: 1, score: 1 });

  /** 記事ごとの応答を指定する。 */
  function mockItems(items: Record<number, () => Response>) {
    jest.spyOn(global, "fetch").mockImplementation(async (input) => {
      const id = input.toString().match(/item\/(\d+)\.json/)?.[1];
      return id ? items[Number(id)]() : Response.json(Object.keys(items).map(Number));
    });
  }

  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  test.each<[string, () => Response]>([
    ["HTTP エラー", () => new Response(null, { status: 500 })],
    ["例外", () => { throw new Error("timeout"); }],
    ["削除済み（null）", () => Response.json(null)],
  ])("1件が%sでも、残りを返してログに残す", async (_name, broken) => {
    mockItems({ 1: () => story(1, "https://x.test/1"), 2: broken });

    const articles = await scrapeHackerNews();

    expect(articles.map((a) => a.url)).toEqual(["https://x.test/1"]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("1 件"), expect.anything());
  });

  test("全件を取得できなければスローする", async () => {
    const broken = () => new Response(null, { status: 503 });
    mockItems({ 1: broken, 2: broken });

    await expect(scrapeHackerNews()).rejects.toThrow("HN item error: 503");
  });

  test("URL のない記事だけなら、失敗にせず空を返す", async () => {
    mockItems({ 1: () => story(1) });

    expect(await scrapeHackerNews()).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });
});

test("評価値: ポイントを入れ、なければ記事だけを返す", async () => {
  const item = { id: 1, type: "story", title: "a", time: 1 };
  jest.spyOn(global, "fetch").mockImplementation(async (input) => {
    const url = input.toString();
    if (url.includes("topstories")) return Response.json([1, 2]);
    return url.includes("item/1.")
      ? Response.json({ ...item, url: "https://x.test/1", score: 75 })
      : Response.json({ ...item, url: "https://x.test/2" });
  });

  const articles = await scrapeHackerNews();

  expect(articles.map((a) => a.score)).toEqual([
    { value: 75, unit: "POINTS" },
    undefined,
  ]);
});
