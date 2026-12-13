import { parseRdfItems } from "./rdf";
import type { ScrapedArticle } from "./types";

const FEED_URL = "https://www.jpcert.or.jp/rss/jpcert.rdf";

/** 注意喚起（/at/ 配下）のみ。Weekly Report はまとめ記事で内容が重複するため除く。 */
export async function scrapeJpcert(): Promise<ScrapedArticle[]> {
  const res = await fetch(FEED_URL, {
    headers: { "User-Agent": "it-dashboard/1.0" },
  });
  if (!res.ok) throw new Error(`JPCERT feed error: ${res.status}`);

  return parseRdfItems(await res.text())
    .filter((item) => new URL(item.url).pathname.startsWith("/at/"))
    .map((item) => ({ sourceType: "JPCERT" as const, tags: [], ...item }));
}
