import { scrapeQiita, scrapeQiitaPopular } from "@/lib/scrapers/qiita";

const MOCK_ITEMS = [
  {
    title: "Rustで作るWebサーバー",
    url: "https://qiita.com/user/items/abc123",
    created_at: "2026-04-14T09:00:00+09:00",
    tags: [{ name: "Rust" }, { name: "Web" }],
    body: "# はじめに\nRust で HTTP サーバーを実装します。",
  },
  {
    title: "Go言語入門",
    url: "https://qiita.com/user/items/def456",
    created_at: "2026-04-13T18:00:00+09:00",
    tags: [],
    body: "",
  },
];

function mockFetchJson(data: unknown) {
  return jest.spyOn(global, "fetch").mockResolvedValueOnce(
    new Response(JSON.stringify(data), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  );
}

function mockFetchText(body: string) {
  return jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(new Response(body, { status: 200 }));
}

function mockFetchError(status: number) {
  return jest.spyOn(global, "fetch").mockResolvedValueOnce(
    new Response(null, { status })
  );
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("scrapeQiita", () => {
  test("正常系: API レスポンスから記事をパースして返す", async () => {
    mockFetchJson(MOCK_ITEMS);

    const articles = await scrapeQiita();

    expect(articles).toHaveLength(2);
    expect(articles[0]).toMatchObject({
      sourceType: "QIITA",
      title: "Rustで作るWebサーバー",
      url: "https://qiita.com/user/items/abc123",
      tags: ["Rust", "Web"],
    });
    expect(articles[0].publishedAt).toBeInstanceOf(Date);
  });

  test("正常系: タグなし記事は tags が空配列になる", async () => {
    mockFetchJson(MOCK_ITEMS);

    const articles = await scrapeQiita();

    expect(articles[1].tags).toEqual([]);
  });

  test("正常系: API v2 の body を bodyText に格納する", async () => {
    mockFetchJson(MOCK_ITEMS);

    const articles = await scrapeQiita();

    expect(articles[0].bodyText).toBe(
      "# はじめに\nRust で HTTP サーバーを実装します。"
    );
  });

  test("正常系: body が空文字の記事は bodyText が undefined になる", async () => {
    mockFetchJson(MOCK_ITEMS);

    const articles = await scrapeQiita();

    expect(articles[1].bodyText).toBeUndefined();
    // 本文が無くても記事自体は保存対象として返る
    expect(articles[1].title).toBe("Go言語入門");
  });

  test("正常系: body が想定外の形式でも記事のパースは継続する", async () => {
    mockFetchJson([{ ...MOCK_ITEMS[0], body: { unexpected: true } }]);

    const articles = await scrapeQiita();

    expect(articles).toHaveLength(1);
    expect(articles[0].bodyText).toBeUndefined();
    expect(articles[0].title).toBe("Rustで作るWebサーバー");
  });

  test("正常系: body フィールド自体が無くてもエラーにならない", async () => {
    const withoutBody = { ...MOCK_ITEMS[0] };
    delete (withoutBody as { body?: unknown }).body;
    mockFetchJson([withoutBody]);

    const articles = await scrapeQiita();

    expect(articles[0].bodyText).toBeUndefined();
  });

  test("異常系: HTTP 429 が返った場合はエラーをスローする", async () => {
    mockFetchError(429);

    await expect(scrapeQiita()).rejects.toThrow("Qiita API error: 429");
  });
});

describe("scrapeQiita の検索条件", () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-20T12:00:00Z"));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test("直近7日・ストック3以上の記事を100件まで検索する", async () => {
    const fetchSpy = mockFetchJson([]);

    await scrapeQiita();

    const url = new URL(String(fetchSpy.mock.calls[0][0]));
    expect(url.pathname).toBe("/api/v2/items");
    expect(url.searchParams.get("per_page")).toBe("100");
    expect(url.searchParams.get("query")).toBe(
      "stocks:>2 created:>=2026-12-13"
    );
  });
});

const POPULAR_FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xml:lang="ja-JP" xmlns="http://www.w3.org/2005/Atom">
  <title>Qiita - 人気の記事</title>
  <link rel="alternate" type="text/html" href="https://qiita.com/popular-items"/>
  <entry>
    <id>tag:qiita.com,2005:PublicArticle/1</id>
    <published>2026-12-19T01:47:57+09:00</published>
    <link rel="alternate" type="text/html" href="https://qiita.com/u/items/aaa?utm_campaign=popular_items&amp;utm_medium=feed&amp;utm_source=popular_items"/>
    <title>Copilot の新機能</title>
    <content type="text">はじめに 抜粋の本文です</content>
    <author><name>u</name></author>
  </entry>
  <entry>
    <id>tag:qiita.com,2005:PublicArticle/2</id>
    <published>2026-12-18T10:00:00+09:00</published>
    <link rel="alternate" type="text/html" href="https://qiita.com/v/items/bbb"/>
    <title>パラメーターのない記事</title>
  </entry>
</feed>`;

describe("scrapeQiitaPopular", () => {
  test("正常系: フィードの記事を返し、URL の計測用パラメーターを取り除く", async () => {
    mockFetchText(POPULAR_FEED);

    const articles = await scrapeQiitaPopular();

    expect(articles.map((a) => a.url)).toEqual([
      "https://qiita.com/u/items/aaa",
      "https://qiita.com/v/items/bbb",
    ]);
    expect(articles[0]).toEqual({
      sourceType: "QIITA",
      title: "Copilot の新機能",
      url: "https://qiita.com/u/items/aaa",
      publishedAt: new Date("2026-12-18T16:47:57Z"),
      tags: [],
    });
  });

  test("正常系: フィードの抜粋は bodyText に保存しない", async () => {
    mockFetchText(POPULAR_FEED);

    const articles = await scrapeQiitaPopular();

    expect(articles.every((a) => !("bodyText" in a))).toBe(true);
  });

  test("異常系: HTTP エラーの場合はエラーをスローする", async () => {
    mockFetchError(503);

    await expect(scrapeQiitaPopular()).rejects.toThrow(
      "Qiita popular feed error: 503"
    );
  });
});

test("評価値: ストック数を入れ、なければ記事だけを返す", async () => {
  mockFetchJson([{ ...MOCK_ITEMS[0], stocks_count: 12 }, MOCK_ITEMS[1]]);

  const articles = await scrapeQiita();

  expect(articles.map((a) => a.score)).toEqual([
    { value: 12, unit: "STOCKS" },
    undefined,
  ]);
});
