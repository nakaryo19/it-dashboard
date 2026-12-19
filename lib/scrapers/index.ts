import { scrapeZenn } from "./zenn";
import { scrapeQiita, scrapeQiitaPopular } from "./qiita";
import { scrapeGitHubTrending } from "./github-trending";
import { scrapeHackerNews } from "./hacker-news";
import { scrapeJpcert } from "./jpcert";
import { scrapeIpa } from "./ipa";
import { scrapeCisaKev } from "./cisa-kev";
import { dedupeByUrl } from "./dedupe";
import { aiScrapers } from "./ai-feeds";
import type { ScrapedArticle, SourceType } from "./types";

export type { ScrapedArticle, SourceType };

export interface ScrapeResult {
  success: SourceType[];
  /** source はソース種別。AI・API連携はどのフィードか分かるようにフィード名が入る。 */
  failed: { source: string; error: string }[];
  articles: ScrapedArticle[];
}

const scrapers: {
  source: SourceType;
  name?: string;
  fn: () => Promise<ScrapedArticle[]>;
}[] = [
  { source: "JPCERT", fn: scrapeJpcert },
  { source: "IPA", fn: scrapeIpa },
  { source: "CISA_KEV", fn: scrapeCisaKev },
  ...aiScrapers,
  { source: "ZENN", name: "Zenn(トレンド)", fn: scrapeZenn },
  // 同じ記事は先に並んだほうを残すので、タグと本文のある検索を人気の記事より前に置く
  { source: "QIITA", name: "Qiita(ストック)", fn: scrapeQiita },
  { source: "QIITA", name: "Qiita(人気の記事)", fn: scrapeQiitaPopular },
  { source: "GITHUB_TRENDING", fn: scrapeGitHubTrending },
  { source: "HACKER_NEWS", fn: scrapeHackerNews },
];

/** 同じ URL が複数のソースにあるとき、小さいほうを残す。載っていないソースは一般。 */
const PRIORITY: Partial<Record<SourceType, number>> = {
  JPCERT: 0,
  IPA: 0,
  CISA_KEV: 0,
  AI_GATEWAY: 1,
  AI_LLM: 2,
  AI_DEVTOOLS: 3,
};
const priority = (a: ScrapedArticle) => PRIORITY[a.sourceType] ?? 4;

export async function scrapeAll(): Promise<ScrapeResult> {
  const results = await Promise.allSettled(
    scrapers.map(({ fn }) => fn())
  );

  const success = new Set<SourceType>();
  const failed: { source: string; error: string }[] = [];
  const articles: ScrapedArticle[] = [];

  results.forEach((result, i) => {
    const { source, name } = scrapers[i];
    if (result.status === "fulfilled") {
      success.add(source);
      articles.push(...result.value);
    } else {
      failed.push({
        source: name ?? source,
        error:
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason),
      });
    }
  });

  // upsert は並行実行されるため、同じ URL が混ざると一意制約違反になる
  const byPriority = articles.sort((a, b) => priority(a) - priority(b));
  return {
    success: [...success],
    failed,
    articles: dedupeByUrl(byPriority),
  };
}
