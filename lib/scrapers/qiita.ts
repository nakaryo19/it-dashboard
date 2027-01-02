import { fetchWithTimeout } from "./fetch";
import { parseFeedItems } from "./feed";
import { ratedSinceQuery } from "./rating";
import { toScore } from "./score";
import type { ScrapedArticle } from "./types";

const HEADERS = { "User-Agent": "it-dashboard/1.0" };

// 検索はいいねで絞れないので、ストックで絞る。直近7日で約90件なので、1回で収まる
const SEARCH_URL = "https://qiita.com/api/v2/items?per_page=100&page=1&query=";
const POPULAR_FEED_URL = "https://qiita.com/popular-items/feed";

interface QiitaItem {
  title: string;
  url: string;
  created_at: string;
  tags: { name: string }[];
  /** Markdown 形式の本文。API v2 の items レスポンスに含まれる。 */
  body?: unknown;
  stocks_count?: unknown;
}

/**
 * API が返す body を bodyText として使える形に正規化する。
 * 文字列でない・空白のみの場合は undefined を返し、記事自体の保存は妨げない。
 */
export function normalizeBody(body: unknown): string | undefined {
  if (typeof body !== "string") return undefined;
  const trimmed = body.trim();
  return trimmed === "" ? undefined : trimmed;
}

/**
 * 「一般」の Qiita。新着ではなく、直近7日でストックのある記事を検索する。
 * 人気の記事フィードと合わせて使う。タグと本文があるので、重複したときはこちらを残す。
 */
export async function scrapeQiita(): Promise<ScrapedArticle[]> {
  const query = encodeURIComponent(ratedSinceQuery(7));
  const res = await fetchWithTimeout(`${SEARCH_URL}${query}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`Qiita API error: ${res.status}`);

  const items: QiitaItem[] = await res.json();
  return items.map((item) => ({
    sourceType: "QIITA" as const,
    title: item.title,
    url: item.url,
    publishedAt: new Date(item.created_at),
    tags: item.tags.map((t) => t.name),
    bodyText: normalizeBody(item.body),
    score: toScore(item.stocks_count, "STOCKS"),
  }));
}

/** フィードの URL に付く計測用パラメーター（utm_…）を除き、API の URL と同じ形にする。 */
function withoutQuery(url: string): string {
  try {
    const u = new URL(url);
    u.search = "";
    u.hash = "";
    return u.toString();
  } catch {
    return url;
  }
}

/**
 * Qiita の公式の「人気の記事」フィード。トップの注目記事にあたる。
 * フィードにタグはなく、抜粋は本文ではないので bodyText には入れない。
 */
export async function scrapeQiitaPopular(): Promise<ScrapedArticle[]> {
  const res = await fetchWithTimeout(POPULAR_FEED_URL, { headers: HEADERS });
  if (!res.ok) throw new Error(`Qiita popular feed error: ${res.status}`);

  return parseFeedItems(await res.text()).map((item) => ({
    sourceType: "QIITA" as const,
    title: item.title,
    url: withoutQuery(item.url),
    publishedAt: item.publishedAt,
    tags: [],
  }));
}
