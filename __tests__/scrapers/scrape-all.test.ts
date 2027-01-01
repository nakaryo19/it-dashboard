jest.mock("@/lib/scrapers/zenn", () => ({ scrapeZenn: jest.fn() }));
jest.mock("@/lib/scrapers/qiita", () => ({
  scrapeQiita: jest.fn(),
  scrapeQiitaPopular: jest.fn(),
}));
jest.mock("@/lib/scrapers/github-trending", () => ({
  scrapeGitHubTrending: jest.fn(),
}));
jest.mock("@/lib/scrapers/hacker-news", () => ({
  scrapeHackerNews: jest.fn(),
}));
jest.mock("@/lib/scrapers/jpcert", () => ({ scrapeJpcert: jest.fn() }));
jest.mock("@/lib/scrapers/ipa", () => ({ scrapeIpa: jest.fn() }));
jest.mock("@/lib/scrapers/cisa-kev", () => ({ scrapeCisaKev: jest.fn() }));
jest.mock("@/lib/scrapers/ai-feeds", () => ({
  aiScrapers: [
    { source: "AI_DEVTOOLS", name: "Zenn(claudecode)", fn: jest.fn() },
    { source: "AI_GATEWAY", name: "Kong", fn: jest.fn() },
    { source: "AI_GATEWAY", name: "MuleSoft", fn: jest.fn() },
  ],
}));

import { scrapeAll } from "@/lib/scrapers";
import { scrapeZenn } from "@/lib/scrapers/zenn";
import { scrapeQiita, scrapeQiitaPopular } from "@/lib/scrapers/qiita";
import { scrapeGitHubTrending } from "@/lib/scrapers/github-trending";
import { scrapeHackerNews } from "@/lib/scrapers/hacker-news";
import { scrapeJpcert } from "@/lib/scrapers/jpcert";
import { scrapeIpa } from "@/lib/scrapers/ipa";
import { scrapeCisaKev } from "@/lib/scrapers/cisa-kev";
import { aiScrapers } from "@/lib/scrapers/ai-feeds";
import type { ScrapedArticle, SourceType } from "@/lib/scrapers/types";

const [devFeed, kongFeed, muleFeed] = aiScrapers.map((s) => jest.mocked(s.fn));

beforeEach(() => {
  jest.resetAllMocks();
  for (const fn of [
    scrapeZenn,
    scrapeQiita,
    scrapeQiitaPopular,
    scrapeGitHubTrending,
    scrapeHackerNews,
    scrapeJpcert,
    scrapeIpa,
    scrapeCisaKev,
    devFeed,
    kongFeed,
    muleFeed,
  ]) {
    jest.mocked(fn).mockResolvedValue([]);
  }
});

const article = (
  sourceType: SourceType,
  url: string,
  extra: Partial<ScrapedArticle> = {}
): ScrapedArticle => ({
  sourceType,
  title: url,
  url,
  publishedAt: null,
  tags: [],
  ...extra,
});

test("複数ソースで URL が重複したら、脆弱性ソースを残して1件にする", async () => {
  jest.mocked(scrapeIpa).mockResolvedValue([article("IPA", "https://x.test/a")]);
  jest
    .mocked(scrapeHackerNews)
    .mockResolvedValue([article("HACKER_NEWS", "https://x.test/a")]);

  const { articles } = await scrapeAll();

  expect(articles).toEqual([article("IPA", "https://x.test/a")]);
});

test("重複は AI Gateway を開発ツールより、AI の分野を一般より優先する", async () => {
  const url = "https://x.test/b";
  devFeed.mockResolvedValue([article("AI_DEVTOOLS", url)]);
  kongFeed.mockResolvedValue([article("AI_GATEWAY", url)]);
  jest.mocked(scrapeZenn).mockResolvedValue([article("ZENN", url)]);

  const { articles } = await scrapeAll();

  expect(articles).toEqual([article("AI_GATEWAY", url)]);
});

test("失敗はフィード名で報告し、他の取得は続け、success は重複させない", async () => {
  kongFeed.mockRejectedValue(new Error("Kong feed error: 500"));
  muleFeed.mockResolvedValue([article("AI_GATEWAY", "https://x.test/c")]);

  const { success, failed, articles } = await scrapeAll();

  expect(failed).toEqual([{ source: "Kong", error: "Kong feed error: 500" }]);
  expect(articles).toHaveLength(1);
  expect(success.filter((s) => s === "AI_GATEWAY")).toHaveLength(1);
});

test("Qiita の検索と人気の記事で URL が重複したら、タグと本文のある検索を残す", async () => {
  const url = "https://qiita.com/u/items/a";
  jest
    .mocked(scrapeQiita)
    .mockResolvedValue([
      article("QIITA", url, { tags: ["Rust"], bodyText: "本文" }),
    ]);
  jest.mocked(scrapeQiitaPopular).mockResolvedValue([
    article("QIITA", url),
    article("QIITA", "https://qiita.com/u/items/b"),
  ]);

  const { articles } = await scrapeAll();

  expect(articles).toEqual([
    article("QIITA", url, { tags: ["Rust"], bodyText: "本文" }),
    article("QIITA", "https://qiita.com/u/items/b"),
  ]);
});

test("Qiita の人気の記事だけが失敗しても、検索の記事は保存し、失敗を名前で報告する", async () => {
  jest
    .mocked(scrapeQiitaPopular)
    .mockRejectedValue(new Error("Qiita popular feed error: 503"));
  jest
    .mocked(scrapeQiita)
    .mockResolvedValue([article("QIITA", "https://qiita.com/u/items/c")]);

  const { success, failed, articles } = await scrapeAll();

  expect(failed).toEqual([
    { source: "Qiita(人気の記事)", error: "Qiita popular feed error: 503" },
  ]);
  expect(articles).toHaveLength(1);
  expect(success).toContain("QIITA");
});

test("Zenn（一般）の失敗は「Zenn(トレンド)」として報告する", async () => {
  jest.mocked(scrapeZenn).mockRejectedValue(new Error("Zenn(トレンド) API error: 500"));

  const { failed } = await scrapeAll();

  expect(failed).toEqual([
    { source: "Zenn(トレンド)", error: "Zenn(トレンド) API error: 500" },
  ]);
});

test("時間切れの情報源は失敗に入り、他の記事は返る", async () => {
  jest
    .mocked(scrapeJpcert)
    .mockRejectedValue(new DOMException("timeout", "TimeoutError"));
  jest
    .mocked(scrapeZenn)
    .mockResolvedValue([article("ZENN", "https://x.test/z")]);

  const { failed, articles } = await scrapeAll();

  expect(failed).toEqual([
    { source: "JPCERT", error: expect.stringContaining("timeout") },
  ]);
  expect(articles).toEqual([article("ZENN", "https://x.test/z")]);
});
