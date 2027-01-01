import { Suspense } from "react";
import {
  findArticlePage,
  findArticlesInOrder,
  toPage,
} from "@/lib/articles";
import {
  AiServiceError,
  isSearchEnabled,
  searchArticleIds,
} from "@/lib/ai-service";
import { GENRES, toGenre } from "@/lib/genres";
import ScrapeStatus from "./_components/ScrapeStatus";
import { isOwner } from "@/lib/owner";
import FilterBar from "./_components/FilterBar";
import SearchBox from "./_components/SearchBox";
import ArticleList from "./_components/ArticleList";
import Pagination from "./_components/Pagination";
import type { Article } from "@/app/generated/prisma/client";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { source, status, q, genre, page, kev } = await searchParams;
  const sourceStr = typeof source === "string" ? source : undefined;
  const statusStr = typeof status === "string" ? status : undefined;
  const owner = await isOwner();
  const searchEnabled = isSearchEnabled();
  const query = searchEnabled && typeof q === "string" ? q.trim() : "";

  const genreKey = toGenre(genre);

  const filter = {
    source: sourceStr,
    status: statusStr,
    genre: genreKey,
    kev: typeof kev === "string" ? kev : undefined,
  };

  let articles: Article[] = [];
  let searchError: string | null = null;
  // 検索結果は分割しないので、一覧を表示するときだけ値が入る
  let paging: Awaited<ReturnType<typeof findArticlePage>> | null = null;

  if (query) {
    // 検索モード: AI サービスで類似記事の ID を得てから記事本体を引く
    try {
      const hits = await searchArticleIds(query);
      articles = await findArticlesInOrder(
        hits.map((h) => h.id),
        filter
      );
    } catch (err) {
      // AI サービスが落ちていても記事一覧・フィルタは使えるようにする
      searchError =
        err instanceof AiServiceError
          ? "検索サービスに接続できませんでした。記事一覧を表示しています。"
          : "検索中にエラーが発生しました。記事一覧を表示しています。";
      paging = await findArticlePage(filter, toPage(page));
      articles = paging.articles;
    }
  } else {
    paging = await findArticlePage(filter, toPage(page));
    articles = paging.articles;
  }

  const isEmpty = articles.length === 0;
  const isFavoriteFilter = statusStr === "favorite";
  const isSearchResult = Boolean(query) && !searchError;

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-6xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">IT情報ダッシュボード</h1>
            <p className="mt-1 text-sm text-zinc-500">
              {GENRES[genreKey].sources.map((s) => s.label).join("・")}
            </p>
          </div>
          <ScrapeStatus />
        </div>

        {/* Search */}
        {searchEnabled && (
          <div className="mb-6">
            <Suspense fallback={<div className="h-16" />}>
              <SearchBox />
            </Suspense>
          </div>
        )}

        {/* Filters */}
        <div className="mb-6">
          <Suspense fallback={<div className="h-8" />}>
            <FilterBar />
          </Suspense>
        </div>

        {searchError && (
          <div
            data-testid="search-error"
            className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          >
            {searchError}
          </div>
        )}

        {isSearchResult && !isEmpty && (
          <p className="mb-4 text-sm text-zinc-500">
            「{query}」の検索結果 {articles.length} 件（関連度順）
          </p>
        )}

        {/* Article list */}
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white py-20 text-center">
            {isSearchResult ? (
              <>
                <p className="text-3xl">🔍</p>
                <p
                  data-testid="search-empty"
                  className="mt-3 font-medium text-zinc-700"
                >
                  該当する記事がありません
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                  別の言い回しで検索するか、フィルタを外してみてください
                </p>
              </>
            ) : isFavoriteFilter ? (
              <>
                <p className="text-3xl">☆</p>
                <p className="mt-3 font-medium text-zinc-700">お気に入りに登録した記事はありません</p>
                <p className="mt-1 text-sm text-zinc-400">
                  記事カードの ☆ ボタンで登録できます
                </p>
              </>
            ) : (
              <>
                <p className="text-3xl">📭</p>
                <p className="mt-3 font-medium text-zinc-700">記事がありません</p>
                <p className="mt-1 text-sm text-zinc-400">
                  「記事を取得」ボタンで最新記事を取得してください
                </p>
              </>
            )}
          </div>
        ) : (
          <ArticleList initialArticles={articles} readOnly={!owner} />
        )}

        {paging && (
          <Suspense>
            <Pagination
              page={paging.page}
              totalPages={paging.totalPages}
              total={paging.total}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
