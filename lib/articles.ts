/**
 * 記事一覧の絞り込み条件と取得。
 * ページ（Server Component）と API Route で同じ条件を使うために切り出す。
 */
import { prisma } from "@/lib/prisma";
import type { SourceType } from "@/app/generated/prisma/enums";
import type { Prisma } from "@/app/generated/prisma/client";
import { hasDescription } from "@/lib/article-view";
import { GENRES, sourcesOf, type Genre } from "@/lib/genres";

const ALL_SOURCES: SourceType[] = (Object.keys(GENRES) as Genre[]).flatMap(
  sourcesOf
);

export interface ArticleFilter {
  source?: string | null;
  status?: string | null;
  /** 指定しなければジャンルで絞らない。 */
  genre?: Genre;
}

/** 不正な値は無視して、指定された条件だけを where に積む。 */
export function buildWhere({ source, status, genre }: ArticleFilter) {
  const where: Record<string, unknown> = {};

  const allowed = genre ? sourcesOf(genre) : ALL_SOURCES;
  const selected = allowed.find((s) => s === source?.toUpperCase());
  if (selected) {
    where.sourceType = selected;
  } else if (genre) {
    where.sourceType = { in: allowed };
  }
  if (status === "read") {
    where.isRead = true;
  } else if (status === "unread") {
    where.isRead = false;
  } else if (status === "favorite") {
    where.isFavorite = true;
  }

  return where;
}

/** Trending で確認できなくなってから、一覧に残す日数。 */
export const STALE_DAYS = 3;

export const LIST_ORDER: Prisma.ArticleOrderByWithRelationInput[] = [
  { sortAt: "desc" },
  // id まで指定して、ページの境目で記事が重複したり抜けたりしないようにする
  { id: "desc" },
];

/**
 * 一覧用の条件。buildWhere に加えて、Trending で確認できなくなった
 * 未読かつお気に入りでない記事を除く。検索では使わない。
 */
export async function buildListWhere(filter: ArticleFilter) {
  const where = buildWhere(filter);

  // 現在時刻を基準にすると、取得が止まったときに全部消えるため、最新の確認日時から数える
  const { _max } = await prisma.article.aggregate({
    where: { sourceType: "GITHUB_TRENDING" },
    _max: { lastSeenAt: true },
  });
  if (!_max.lastSeenAt) return where;

  const cutoff = new Date(
    _max.lastSeenAt.getTime() - STALE_DAYS * 24 * 60 * 60 * 1000
  );
  return {
    ...where,
    NOT: {
      sourceType: "GITHUB_TRENDING",
      lastSeenAt: { lt: cutoff },
      isRead: false,
      isFavorite: false,
    },
  };
}

type ListQuery = {
  where: Record<string, unknown>;
  orderBy?: Prisma.ArticleFindManyArgs["orderBy"];
  skip?: number;
  take?: number;
};

/**
 * 一覧に必要な列だけを読む。本文は大きいので最初の取得では除き、
 * 説明文を表示するソースの分だけを後から足す。
 */
export async function findListArticles({
  where,
  orderBy,
  skip,
  take,
}: ListQuery) {
  const rows = await prisma.article.findMany({
    where,
    ...(orderBy ? { orderBy } : {}),
    ...(take !== undefined ? { skip, take } : {}),
    omit: { bodyText: true },
  });

  const ids = rows.filter((a) => hasDescription(a.sourceType)).map((a) => a.id);
  const described = ids.length
    ? await prisma.article.findMany({
        where: { id: { in: ids }, bodyText: { not: null } },
        select: { id: true, bodyText: true },
      })
    : [];
  const bodyById = new Map(described.map((a) => [a.id, a.bodyText]));

  return rows.map((a) => ({ ...a, bodyText: bodyById.get(a.id) ?? null }));
}

export const PAGE_SIZE = 50;

/** URL の page を読む。数値でないか1未満は1ページ目。 */
export function toPage(value: unknown): number {
  const page = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 1;
  return Math.max(1, page);
}

/** 一覧の1ページ分。大きすぎるページ番号は最後のページに丸める。 */
export async function findArticlePage(filter: ArticleFilter, page: number) {
  const where = await buildListWhere(filter);
  const total = await prisma.article.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, totalPages);

  const articles = await findListArticles({
    where,
    orderBy: LIST_ORDER,
    skip: (current - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return { articles, total, page: current, totalPages };
}

/**
 * 検索結果の記事 ID 配列から記事本体を取得する。
 *
 * フィルタは AND で適用し、並び順は ids の順（＝類似度順）を維持する。
 * フィルタで除外された記事は結果から落ちる。
 */
export async function findArticlesInOrder(
  ids: string[],
  filter: ArticleFilter
) {
  if (ids.length === 0) return [];

  const articles = await findListArticles({
    where: { ...buildWhere(filter), id: { in: ids } },
  });

  const order = new Map(ids.map((id, i) => [id, i]));
  return articles.sort(
    (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)
  );
}
