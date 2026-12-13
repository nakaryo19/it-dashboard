/**
 * ブラウザに渡す記事の形。クライアントからも使うので、サーバー専用の依存を持たせない。
 */
import type { SourceType } from "@/lib/scrapers/types";

/** bodyText が短い説明文のソース。Qiita などの全文は画面に出さないので送らない。 */
export const SOURCES_WITH_DESCRIPTION: SourceType[] = [
  "GITHUB_TRENDING",
  "CISA_KEV",
];

export function hasDescription(sourceType: SourceType): boolean {
  return SOURCES_WITH_DESCRIPTION.includes(sourceType);
}

/** 表示しない本文を落とす。 */
export function toListArticle<
  T extends { sourceType: SourceType; bodyText: string | null },
>(article: T): T {
  return hasDescription(article.sourceType)
    ? article
    : { ...article, bodyText: null };
}
