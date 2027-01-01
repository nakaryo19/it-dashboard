import { scrapeJpcert } from "@/lib/scrapers/jpcert";

const item = (path: string, title: string) => `
  <item rdf:about="https://www.jpcert.or.jp${path}">
    <title>${title}</title>
    <link>https://www.jpcert.or.jp${path}</link>
    <dc:date>2026-12-11T13:30+09:00</dc:date>
  </item>`;

const rdf = (items: string) => `<?xml version="1.0"?>
<rdf:RDF xmlns="http://purl.org/rss/1.0/" xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel><title>JPCERT/CC</title></channel>${items}
</rdf:RDF>`;

afterEach(() => jest.restoreAllMocks());

describe("scrapeJpcert", () => {
  test("注意喚起と CyberNewsFlash を残し、それ以外は除く", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        rdf(
          item("/at/2026/at260039.html", "注意喚起: A &amp; B") +
            item("/wr/2026/wr261209.html#1", "Weekly Report: C") +
            item("/newsflash/2026121801.html", "CyberNewsFlash: PHP") +
            item("/event/2026/a.html", "イベント")
        )
      )
    );

    expect(await scrapeJpcert()).toEqual([
      {
        sourceType: "JPCERT",
        title: "注意喚起: A & B",
        url: "https://www.jpcert.or.jp/at/2026/at260039.html",
        publishedAt: new Date("2026-12-11T04:30:00Z"),
        tags: [],
      },
      expect.objectContaining({
        url: "https://www.jpcert.or.jp/newsflash/2026121801.html",
      }),
    ]);
    expect(fetch).toHaveBeenCalledWith(
      "https://www.jpcert.or.jp/rss/jpcert-all.rdf",
      expect.anything()
    );
  });

  test("item が1件だけでも取得できる", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response(rdf(item("/at/2026/a.html", "A"))));

    expect(await scrapeJpcert()).toHaveLength(1);
  });

  test("HTTP エラーはスローする", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 500 }));

    await expect(scrapeJpcert()).rejects.toThrow("JPCERT feed error: 500");
  });
});
