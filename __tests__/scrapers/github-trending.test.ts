import { scrapeGitHubTrending } from "@/lib/scrapers/github-trending";

// GitHub Trending HTML の最小構造を再現
const MOCK_HTML = `
<html>
<body>
  <article class="Box-row">
    <h2 class="h3 lh-condensed">
      <a href="/vercel/next.js" data-view-component="true">
        vercel/next.js
      </a>
    </h2>
    <span itemprop="programmingLanguage">TypeScript</span>
  </article>
  <article class="Box-row">
    <h2 class="h3 lh-condensed">
      <a href="/torvalds/linux">
        torvalds / linux
      </a>
    </h2>
    <span itemprop="programmingLanguage">C</span>
  </article>
  <article class="Box-row">
    <h2 class="h3 lh-condensed">
      <a href="/golang/go">
        golang/go
      </a>
    </h2>
  </article>
</body>
</html>`;

function mockFetchHtml(html: string) {
  return jest.spyOn(global, "fetch").mockResolvedValueOnce(
    new Response(html, {
      status: 200,
      headers: { "Content-Type": "text/html" },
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

describe("scrapeGitHubTrending", () => {
  test("正常系: HTML からリポジトリを抽出して返す", async () => {
    mockFetchHtml(MOCK_HTML);

    const articles = await scrapeGitHubTrending();

    expect(articles.length).toBeGreaterThanOrEqual(1);
    expect(articles[0].sourceType).toBe("GITHUB_TRENDING");
  });

  test("正常系: url が https://github.com/owner/repo 形式になる", async () => {
    mockFetchHtml(MOCK_HTML);

    const articles = await scrapeGitHubTrending();
    const next = articles.find((a) => a.url.includes("next.js"));

    expect(next).toBeDefined();
    expect(next!.url).toBe("https://github.com/vercel/next.js");
    expect(next!.title).toBe("vercel/next.js");
  });

  test("正常系: 言語バッジが tags に入る", async () => {
    mockFetchHtml(MOCK_HTML);

    const articles = await scrapeGitHubTrending();
    const next = articles.find((a) => a.url.includes("next.js"));

    expect(next!.tags).toEqual(["TypeScript"]);
  });

  test("正常系: 言語バッジがない場合は tags が空配列", async () => {
    mockFetchHtml(MOCK_HTML);

    const articles = await scrapeGitHubTrending();
    const golang = articles.find((a) => a.url.includes("golang/go"));

    expect(golang).toBeDefined();
    expect(golang!.tags).toEqual([]);
  });

  test("正常系: publishedAt は null", async () => {
    mockFetchHtml(MOCK_HTML);

    const articles = await scrapeGitHubTrending();

    expect(articles[0].publishedAt).toBeNull();
  });

  test("正常系: h2 の a タグを持たない article ブロックはスキップされる", async () => {
    const htmlWithInvalidBlock = `
<html><body>
  <article class="Box-row">
    <p>リンクのない不正なブロック</p>
  </article>
  <article class="Box-row">
    <h2><a href="/valid/repo">valid/repo</a></h2>
  </article>
</body></html>`;
    mockFetchHtml(htmlWithInvalidBlock);

    const articles = await scrapeGitHubTrending();

    // 不正なブロックはスキップされ、有効な1件のみ返る
    expect(articles).toHaveLength(1);
    expect(articles[0].url).toBe("https://github.com/valid/repo");
  });

  test("異常系: HTTP 503 が返った場合はエラーをスローする", async () => {
    mockFetchError(503);

    await expect(scrapeGitHubTrending()).rejects.toThrow(
      "GitHub Trending error: 503"
    );
  });

  describe("説明文の取得", () => {
    const HTML_WITH_DESC = `
<html><body>
  <article class="Box-row">
    <h2 class="h3"><a href="/a/with-desc">a / with-desc</a></h2>
    <p class="col-9 color-fg-muted my-1 pr-4">
      The <g-emoji>🚀</g-emoji> React &amp; Vue   toolkit &lt;fast&gt; &#39;ok&#39; &#x41;
      next line
    </p>
  </article>
  <article class="Box-row">
    <h2 class="h3"><a href="/b/no-desc">b / no-desc</a></h2>
  </article>
  <article class="Box-row">
    <h2 class="h3"><a href="/c/empty-desc">c / empty-desc</a></h2>
    <p class="col-9 color-fg-muted my-1 pr-4">
    </p>
  </article>
</body></html>`;

    test("説明文が bodyText に入り、タグ除去・エンティティのデコード・空白の正規化が行われる", async () => {
      mockFetchHtml(HTML_WITH_DESC);

      const articles = await scrapeGitHubTrending();
      const a = articles.find((x) => x.url.endsWith("/a/with-desc"));

      expect(a!.bodyText).toBe(
        "The 🚀 React & Vue toolkit <fast> 'ok' A next line"
      );
    });

    test("説明文がないリポジトリの bodyText は undefined", async () => {
      mockFetchHtml(HTML_WITH_DESC);

      const articles = await scrapeGitHubTrending();
      const b = articles.find((x) => x.url.endsWith("/b/no-desc"));

      expect(b).toBeDefined();
      expect(b!.bodyText).toBeUndefined();
    });

    test("説明文が空になるリポジトリの bodyText は undefined", async () => {
      mockFetchHtml(HTML_WITH_DESC);

      const articles = await scrapeGitHubTrending();
      const c = articles.find((x) => x.url.endsWith("/c/empty-desc"));

      expect(c!.bodyText).toBeUndefined();
    });
  });
});

describe("評価値: 今日のスター増加数", () => {
  const row = (repo: string, stars = "") => `
  <article class="Box-row">
    <h2><a href="/${repo}">${repo}</a></h2>
    <a href="/${repo}/stargazers">365,026</a>
    <span class="float-sm-right">
      <svg></svg>
      ${stars}
    </span>
  </article>`;

  test("桁区切りと単数形を読み、総スター数とは取り違えない", async () => {
    mockFetchHtml(row("a/a", "1,564 stars today") + row("b/b", "1 star today"));

    const articles = await scrapeGitHubTrending();

    expect(articles.map((a) => a.score)).toEqual([
      { value: 1564, unit: "STARS_TODAY" },
      { value: 1, unit: "STARS_TODAY" },
    ]);
  });

  test("表記がなくなっても記事を返し、ログに残す", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    mockFetchHtml(row("a/a"));

    const articles = await scrapeGitHubTrending();

    expect(articles).toHaveLength(1);
    expect(articles[0].score).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
