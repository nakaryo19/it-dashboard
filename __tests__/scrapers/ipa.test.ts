import { scrapeIpa } from "@/lib/scrapers/ipa";

const item = (slug: string, title: string, date: string) => `
  <item rdf:about="https://www.ipa.go.jp/security/${slug}.html">
    <title>${title}</title>
    <link>https://www.ipa.go.jp/security/${slug}.html</link>
    <dc:date>${date}T00:00:00+09:00</dc:date>
  </item>`;

const XML = `<?xml version="1.0"?>
<rdf:RDF xmlns="http://purl.org/rss/1.0/" xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/">
  ${item("ms", "Microsoft 製品の脆弱性", "2026-12-09")}
  ${item("adobe", "Adobe の脆弱性", "2026-12-09")}
  ${item("ms", "更新：Microsoft 製品の脆弱性", "2026-12-11")}
</rdf:RDF>`;

afterEach(() => jest.restoreAllMocks());

describe("scrapeIpa", () => {
  test("同じ URL は日付が最も新しい1件になる", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce(new Response(XML));

    const articles = await scrapeIpa();

    expect(articles).toHaveLength(2);
    expect(articles[0]).toEqual({
      sourceType: "IPA",
      title: "更新：Microsoft 製品の脆弱性",
      url: "https://www.ipa.go.jp/security/ms.html",
      publishedAt: new Date("2026-12-10T15:00:00Z"),
      tags: [],
    });
  });

  test("HTTP エラーはスローする", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 503 }));

    await expect(scrapeIpa()).rejects.toThrow("IPA feed error: 503");
  });
});
