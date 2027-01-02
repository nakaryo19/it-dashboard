import { aiScrapers } from "@/lib/scrapers/ai-feeds";

const run = (name: string) => aiScrapers.find((s) => s.name === name)!.fn();

function mockResponse(body: string, status = 200) {
  return jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(new Response(body, { status }));
}

const RSS = `<?xml version="1.0"?>
<rss version="2.0"><channel><title>Kong</title>
  <item>
    <title><![CDATA[AI Gateway & MCP]]></title>
    <link>https://konghq.com/blog/a</link>
    <pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate>
  </item>
  <item>
    <title>Kong&#8217;s &amp; more</title>
    <link>https://konghq.com/blog/b</link>
  </item>
</channel></rss>`;

const ATOM = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title>v2.1.0</title>
    <link rel="alternate" type="text/html" href="https://github.com/anthropics/claude-code/releases/tag/v2.1.0"/>
    <updated>2026-12-14T00:00:00Z</updated>
  </entry>
</feed>`;

afterEach(() => jest.restoreAllMocks());

describe("AI・API連携のフィード", () => {
  test("RSS: 分野と情報源のタグを付け、参照文字を戻す", async () => {
    mockResponse(RSS);

    const [a, b] = await run("Kong");

    expect(a).toEqual({
      sourceType: "AI_GATEWAY",
      title: "AI Gateway & MCP",
      url: "https://konghq.com/blog/a",
      publishedAt: new Date("2026-12-14T10:00:00Z"),
      tags: ["Kong"],
    });
    expect(b.title).toBe("Kong’s & more");
    expect(b.publishedAt).toBeNull();
  });

  test("記事の少ない Zenn トピックは RSS で全件取り、トピック名もタグにする", async () => {
    mockResponse(RSS);

    const articles = await run("Zenn(kong)");

    expect(articles).toHaveLength(2);
    expect(articles[0].tags).toEqual(["Zenn", "kong"]);
  });

  test("記事の多い Zenn トピックは週間ランキングのいいね3以上に絞る", async () => {
    const item = (slug: string, liked: number) => ({
      title: slug,
      path: `/u/articles/${slug}`,
      published_at: "2026-12-14T09:00:00+09:00",
      liked_count: liked,
    });
    const fetchSpy = mockResponse(
      JSON.stringify({ articles: [item("good", 3), item("new", 2)] })
    );

    expect(await run("Zenn(mcp)")).toEqual([
      {
        sourceType: "AI_LLM",
        title: "good",
        url: "https://zenn.dev/u/articles/good",
        publishedAt: new Date("2026-12-14T00:00:00Z"),
        tags: ["Zenn", "mcp"],
        score: { value: 3, unit: "LIKES" },
      },
    ]);
    expect(String(fetchSpy.mock.calls[0][0])).toContain(
      "topicname=mcp&order=weekly"
    );
  });

  test("Atom: リンクは href を使い、版番号に製品名を付ける", async () => {
    mockResponse(ATOM);

    expect(await run("Claude Code")).toEqual([
      {
        sourceType: "AI_DEVTOOLS",
        title: "Claude Code v2.1.0",
        url: "https://github.com/anthropics/claude-code/releases/tag/v2.1.0",
        publishedAt: new Date("2026-12-14T00:00:00Z"),
        tags: ["Claude Code"],
      },
    ]);
  });

  test("Qiita: タグで分野を分け、本文は bodyText に入れる", async () => {
    const item = (id: string, tag: string) => ({
      title: id,
      url: `https://qiita.com/u/items/${id}`,
      created_at: "2026-12-14T09:00:00+09:00",
      tags: [{ name: tag }],
      body: "本文",
      stocks_count: 7,
    });
    const fetchSpy = mockResponse(
      JSON.stringify([item("k", "Kong"), item("m", "MCP")])
    );

    const articles = await run("Qiita(API)");

    expect(articles.map((a) => a.sourceType)).toEqual(["AI_GATEWAY", "AI_LLM"]);
    expect(articles[0].tags).toEqual(["Qiita", "Kong"]);
    expect(articles[0].bodyText).toBe("本文");
    expect(articles[0].score).toEqual({ value: 7, unit: "STOCKS" });
    expect(decodeURIComponent(String(fetchSpy.mock.calls[0][0]))).toContain(
      "query=tag:Kong OR tag:APIGateway OR tag:MuleSoft"
    );
  });

  test("Qiita の MCP タグは直近30日のストック3以上に絞る", async () => {
    jest.useFakeTimers({ now: new Date("2026-12-15T00:00:00Z") });
    const fetchSpy = mockResponse("[]");

    await run("Qiita(MCP)");
    jest.useRealTimers();

    expect(decodeURIComponent(String(fetchSpy.mock.calls[0][0]))).toContain(
      "query=tag:MCP stocks:>2 created:>=2026-11-15"
    );
  });

  test("HTTP エラーはスローする", async () => {
    mockResponse("", 503);

    await expect(run("Kong")).rejects.toThrow("Kong feed error: 503");
  });
});
