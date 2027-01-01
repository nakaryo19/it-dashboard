import { fetchWithTimeout } from "./fetch";
import { parseRdfItems } from "./rdf";
import { dedupeByUrl } from "./dedupe";
import type { ScrapedArticle } from "./types";

const FEED_URL = "https://www.ipa.go.jp/security/alert-rss.rdf";

export async function scrapeIpa(): Promise<ScrapedArticle[]> {
  const res = await fetchWithTimeout(FEED_URL, {
    headers: { "User-Agent": "it-dashboard/1.0" },
  });
  if (!res.ok) throw new Error(`IPA feed error: ${res.status}`);

  // 更新のたびに同じ URL が追加されるので、日付が最も新しい1件を残す
  const newestFirst = parseRdfItems(await res.text()).sort(
    (a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0)
  );
  return dedupeByUrl(newestFirst).map((item) => ({
    sourceType: "IPA" as const,
    tags: [],
    ...item,
  }));
}
