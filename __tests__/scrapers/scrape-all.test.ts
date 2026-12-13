jest.mock("@/lib/scrapers/zenn", () => ({ scrapeZenn: jest.fn() }));
jest.mock("@/lib/scrapers/qiita", () => ({ scrapeQiita: jest.fn() }));
jest.mock("@/lib/scrapers/github-trending", () => ({
  scrapeGitHubTrending: jest.fn(),
}));
jest.mock("@/lib/scrapers/hacker-news", () => ({
  scrapeHackerNews: jest.fn(),
}));
jest.mock("@/lib/scrapers/jpcert", () => ({ scrapeJpcert: jest.fn() }));
jest.mock("@/lib/scrapers/ipa", () => ({ scrapeIpa: jest.fn() }));
jest.mock("@/lib/scrapers/cisa-kev", () => ({ scrapeCisaKev: jest.fn() }));

import { scrapeAll } from "@/lib/scrapers";
import { scrapeZenn } from "@/lib/scrapers/zenn";
import { scrapeQiita } from "@/lib/scrapers/qiita";
import { scrapeGitHubTrending } from "@/lib/scrapers/github-trending";
import { scrapeHackerNews } from "@/lib/scrapers/hacker-news";
import { scrapeJpcert } from "@/lib/scrapers/jpcert";
import { scrapeIpa } from "@/lib/scrapers/ipa";
import { scrapeCisaKev } from "@/lib/scrapers/cisa-kev";
import type { ScrapedArticle, SourceType } from "@/lib/scrapers/types";

const article = (sourceType: SourceType, url: string): ScrapedArticle => ({
  sourceType,
  title: url,
  url,
  publishedAt: null,
  tags: [],
});

test("複数ソースで URL が重複したら、脆弱性ソースを残して1件にする", async () => {
  for (const fn of [scrapeZenn, scrapeQiita, scrapeGitHubTrending, scrapeCisaKev]) {
    jest.mocked(fn).mockResolvedValue([]);
  }
  jest.mocked(scrapeJpcert).mockResolvedValue([]);
  jest.mocked(scrapeIpa).mockResolvedValue([article("IPA", "https://x.test/a")]);
  jest
    .mocked(scrapeHackerNews)
    .mockResolvedValue([article("HACKER_NEWS", "https://x.test/a")]);

  const { articles } = await scrapeAll();

  expect(articles).toEqual([article("IPA", "https://x.test/a")]);
});
