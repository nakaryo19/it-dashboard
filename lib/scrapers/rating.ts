/** 評価で絞るとき、いいね・ストックがこの数以上の記事だけを保存する。 */
export const MIN_RATING = 3;

/**
 * Qiita の検索クエリ。直近 days 日に投稿され、ストックが MIN_RATING 以上の記事。
 * 検索は「いいね」では絞れないため、ストックを使う。
 */
export function ratedSinceQuery(days: number): string {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return `stocks:>${MIN_RATING - 1} created:>=${since.toISOString().slice(0, 10)}`;
}
