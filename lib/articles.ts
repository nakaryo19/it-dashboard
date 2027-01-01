/**
 * 記事一覧の絞り込み条件と取得。
 * ページ（Server Component）と API Route で同じ条件を使うために切り出す。
 */
import { prisma } from "@/lib/prisma";
import type { SourceType } from "@/app/generated/prisma/enums";
import type { Prisma } from "@/app/generated/prisma/client";
import { hasDescription } from "@/lib/article-view";
import { GENRES, sourcesOf, type Genre } from "@/lib/genres";
import { RANSOMWARE_TAG } from "@/lib/watchlist";

const ALL_SOURCES: SourceType[] = (Object.keys(GENRES) as Genre[]).flatMap(
  sourcesOf
);

export interface ArticleFilter {
  source?: string | null;
  status?: string | null;
  /** 指定しなければジャンルで絞らない。 */
  genre?: Genre;
  /** "all" なら、関係しない CISA KEV も一覧に出す。 */
  kev?: string | null;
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

/** ウォッチリストに該当する脆弱性を、先頭に固定する日数。 */
export const PIN_DAYS = 7;

const daysBefore = (date: Date, days: number) =>
  new Date(date.getTime() - days * 24 * 60 * 60 * 1000);

/** 絞り込みの結果に CISA KEV が含まれうるか。 */
function includesKev({ sourceType }: Record<string, unknown>): boolean {
  if (sourceType === undefined) return true;
  const types =
    typeof sourceType === "string"
      ? [sourceType]
      : (sourceType as { in: string[] }).in;
  return types.includes("CISA_KEV");
}

/** 通常の一覧から外す記事の条件。既読とお気に入りは外さない。 */
async function hiddenConditions(
  where: Record<string, unknown>,
  { kev }: ArticleFilter
) {
  const untouched = { isRead: false, isFavorite: false };
  const hidden: Prisma.ArticleWhereInput[] = [];

  // 現在時刻を基準にすると、取得が止まったときに全部消えるため、最新の確認日時から数える
  const { _max } = await prisma.article.aggregate({
    where: { sourceType: "GITHUB_TRENDING" },
    _max: { lastSeenAt: true },
  });
  if (_max.lastSeenAt) {
    hidden.push({
      sourceType: "GITHUB_TRENDING",
      lastSeenAt: { lt: daysBefore(_max.lastSeenAt, STALE_DAYS) },
      ...untouched,
    });
  }

  if (kev !== "all" && includesKev(where)) {
    hidden.push({
      sourceType: "CISA_KEV",
      watchTerms: { isEmpty: true },
      NOT: { tags: { has: RANSOMWARE_TAG } },
      ...untouched,
    });
  }

  return hidden;
}

/**
 * 一覧用の条件。buildWhere に加えて、Trending で確認できなくなった記事と、
 * 関係しない CISA KEV を除く。検索では使わない。
 */
export async function buildListWhere(filter: ArticleFilter) {
  const where = buildWhere(filter);
  const hidden = await hiddenConditions(where, filter);
  return hidden.length
    ? { ...where, AND: hidden.map((NOT) => ({ NOT })) }
    : where;
}

/**
 * 一覧の並びを、先に表示するまとまりに分ける。脆弱性ジャンルでは、
 * 直近の該当記事とそれ以外の2つ。他のジャンルは分けない。
 */
function listSections(
  where: Record<string, unknown>,
  { genre }: ArticleFilter
): Record<string, unknown>[] {
  if (genre !== "vuln") return [where];

  const pinned: Prisma.ArticleWhereInput = {
    watchTerms: { isEmpty: false },
    sortAt: { gte: daysBefore(new Date(), PIN_DAYS) },
  };
  const and = (where.AND ?? []) as Prisma.ArticleWhereInput[];
  return [
    { ...where, AND: [...and, pinned] },
    { ...where, AND: [...and, { NOT: pinned }] },
  ];
}

/** 記事 API が返す項目。 */
const API_FIELDS = {
  id: true,
  sourceType: true,
  title: true,
  url: true,
  publishedAt: true,
  tags: true,
  isRead: true,
  isFavorite: true,
} satisfies Prisma.ArticleSelect;

type ApiArticle = Prisma.ArticleGetPayload<{ select: typeof API_FIELDS }>;

/**
 * 記事 API 用の取得。条件と並びは一覧と同じで、ページに分けない。
 * since は、その日時以降に最初に確認した記事に絞る。
 */
export async function findApiArticles(
  filter: ArticleFilter,
  { since, limit }: { since?: Date; limit?: number } = {}
): Promise<ApiArticle[]> {
  const where = {
    ...(await buildListWhere(filter)),
    ...(since ? { firstSeenAt: { gte: since } } : {}),
  };

  const articles: ApiArticle[] = [];
  for (const section of listSections(where, filter)) {
    const take = limit === undefined ? undefined : limit - articles.length;
    if (take === 0) break;
    articles.push(
      ...(await prisma.article.findMany({
        where: section,
        orderBy: LIST_ORDER,
        take,
        select: API_FIELDS,
      }))
    );
  }
  return articles;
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

  // まとまりをまたいで、ページの skip と take を割り振る
  const sections = listSections(where, filter);
  const articles: Awaited<ReturnType<typeof findListArticles>> = [];
  let skip = (current - 1) * PAGE_SIZE;
  for (const [i, section] of sections.entries()) {
    const take = PAGE_SIZE - articles.length;
    if (take === 0) break;
    // 最後のまとまりは件数を数えなくても読める
    if (i < sections.length - 1) {
      const size = await prisma.article.count({ where: section });
      if (skip >= size) {
        skip -= size;
        continue;
      }
    }
    articles.push(
      ...(await findListArticles({
        where: section,
        orderBy: LIST_ORDER,
        skip,
        take,
      }))
    );
    skip = 0;
  }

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
