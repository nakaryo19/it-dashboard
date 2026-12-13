import { scrapeCisaKev } from "@/lib/scrapers/cisa-kev";

const vuln = (cveID: string, dateAdded: string, extra = {}) => ({
  cveID,
  vendorProject: "Vite",
  product: "Vite",
  vulnerabilityName: "Vite Encoding Vulnerability",
  dateAdded,
  shortDescription: "Vite contains a vulnerability.",
  knownRansomwareCampaignUse: "Unknown",
  ...extra,
});

function mockKev(vulnerabilities: unknown[]) {
  jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(Response.json({ vulnerabilities }));
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date("2026-12-13T00:00:00Z") });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("scrapeCisaKev", () => {
  test("直近30日分をマッピングする", async () => {
    mockKev([
      vuln("CVE-2026-1", "2026-12-11"),
      vuln("CVE-2026-2", "2026-11-13"),
      vuln("CVE-2026-3", "2026-11-12"),
    ]);

    const articles = await scrapeCisaKev();

    expect(articles.map((a) => a.url)).toEqual([
      "https://nvd.nist.gov/vuln/detail/CVE-2026-1",
      "https://nvd.nist.gov/vuln/detail/CVE-2026-2",
    ]);
    expect(articles[0]).toEqual({
      sourceType: "CISA_KEV",
      title: "CVE-2026-1: Vite Encoding Vulnerability",
      url: "https://nvd.nist.gov/vuln/detail/CVE-2026-1",
      publishedAt: new Date("2026-12-11"),
      tags: ["Vite"],
      bodyText: "Vite contains a vulnerability.",
    });
  });

  test("ランサムウェアでの悪用はタグの先頭に付ける", async () => {
    mockKev([
      vuln("CVE-2026-1", "2026-12-11", {
        vendorProject: "JetBrains",
        product: "TeamCity",
        knownRansomwareCampaignUse: "Known",
      }),
    ]);

    const [article] = await scrapeCisaKev();

    expect(article.tags).toEqual(["ランサムウェア悪用", "JetBrains", "TeamCity"]);
  });

  test("HTTP エラーはスローする", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 403 }));

    await expect(scrapeCisaKev()).rejects.toThrow("CISA KEV error: 403");
  });

  test("想定外の形式はスローする", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce(Response.json({}));

    await expect(scrapeCisaKev()).rejects.toThrow("unexpected format");
  });
});
