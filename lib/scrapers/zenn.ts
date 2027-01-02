import { fetchWithTimeout } from "./fetch";
import { MIN_RATING } from "./rating";
import { toScore } from "./score";
import type { ScrapedArticle } from "./types";

const API_URL = "https://zenn.dev/api/articles";
const HEADERS = { "User-Agent": "it-dashboard/1.0" };

interface ZennArticle {
  title: string;
  path: string;
  published_at: string;
  liked_count: number;
}

export type RankedZennArticle = Pick<
  ScrapedArticle,
  "title" | "url" | "publishedAt" | "score"
>;

/**
 * Zenn の記事一覧 API から、いいねが MIN_RATING 以上の記事を取る。
 * 非公式の API なので、形が変わったら失敗として報告される。
 * params に order を指定しなければ、トップの「トレンド」と同じ並びになる。
 */
export async function fetchRankedZenn(
  name: string,
  params: Record<string, string> = {}
): Promise<RankedZennArticle[]> {
  const query = new URLSearchParams({ ...params, count: "50" });
  const res = await fetchWithTimeout(`${API_URL}?${query}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`${name} API error: ${res.status}`);

  const { articles }: { articles: ZennArticle[] } = await res.json();
  return articles
    .filter((a) => a.liked_count >= MIN_RATING)
    .map((a) => ({
      title: a.title,
      url: `https://zenn.dev${a.path}`,
      publishedAt: new Date(a.published_at),
      score: toScore(a.liked_count, "LIKES"),
    }));
}

/** 「一般」の Zenn。新着ではなく、トレンド順の記事から評価のあるものだけを取る。 */
export async function scrapeZenn(): Promise<ScrapedArticle[]> {
  const articles = await fetchRankedZenn("Zenn(トレンド)");
  // API は記事のトピックを返さないので、タグは付かない
  return articles.map((a) => ({ ...a, sourceType: "ZENN" as const, tags: [] }));
}
