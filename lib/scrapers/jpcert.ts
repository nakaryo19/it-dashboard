import { fetchWithTimeout } from "./fetch";
import { parseRdfItems } from "./rdf";
import type { ScrapedArticle } from "./types";

const FEED_URL = "https://www.jpcert.or.jp/rss/jpcert-all.rdf";

/**
 * 注意喚起と CyberNewsFlash。CyberNewsFlash は jpcert.rdf に含まれないため、全体の新着を読む。
 * Weekly Report はまとめ記事で内容が重複するため除く。
 */
const TARGET_PATHS = ["/at/", "/newsflash/"];

export async function scrapeJpcert(): Promise<ScrapedArticle[]> {
  const res = await fetchWithTimeout(FEED_URL, {
    headers: { "User-Agent": "it-dashboard/1.0" },
  });
  if (!res.ok) throw new Error(`JPCERT feed error: ${res.status}`);

  return parseRdfItems(await res.text())
    .filter((item) => {
      const { pathname } = new URL(item.url);
      return TARGET_PATHS.some((path) => pathname.startsWith(path));
    })
    .map((item) => ({ sourceType: "JPCERT" as const, tags: [], ...item }));
}
