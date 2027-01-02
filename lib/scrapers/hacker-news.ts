import { fetchWithTimeout } from "./fetch";
import { toScore } from "./score";
import type { ScrapedArticle } from "./types";

const HN_BASE = "https://hacker-news.firebaseio.com/v0";
const TOP_STORIES_LIMIT = 20;

interface HNItem {
  id: number;
  title: string;
  url?: string;
  time: number;
  score?: unknown;
  type: string;
}

async function fetchItem(id: number): Promise<HNItem> {
  const res = await fetchWithTimeout(`${HN_BASE}/item/${id}.json`);
  if (!res.ok) throw new Error(`HN item error: ${res.status}`);

  // 削除された記事は null が返る
  const item: HNItem | null = await res.json();
  if (!item) throw new Error(`HN item not found: ${id}`);
  return item;
}

export async function scrapeHackerNews(): Promise<ScrapedArticle[]> {
  const idsRes = await fetchWithTimeout(`${HN_BASE}/topstories.json`);
  if (!idsRes.ok) throw new Error(`HN topstories error: ${idsRes.status}`);

  const ids: number[] = await idsRes.json();
  const topIds = ids.slice(0, TOP_STORIES_LIMIT);

  const results = await Promise.allSettled(topIds.map(fetchItem));
  const items = results.flatMap((r) =>
    r.status === "fulfilled" ? [r.value] : []
  );
  const errors = results.flatMap((r) =>
    r.status === "rejected" ? [r.reason] : []
  );
  // 一部が欠けても残りを保存する。1件も取れないときは障害として報告する
  if (errors.length > 0) {
    if (items.length === 0) throw errors[0];
    console.warn(`HN: ${errors.length} 件の記事を取得できませんでした`, errors[0]);
  }

  return items
    .filter((item) => item.type === "story" && item.url)
    .map((item) => ({
      sourceType: "HACKER_NEWS" as const,
      title: item.title,
      url: item.url!,
      publishedAt: item.time ? new Date(item.time * 1000) : null,
      tags: [],
      score: toScore(item.score, "POINTS"),
    }));
}
