/**
 * 全ソースから記事を取得して保存し、結果を ScrapeRun に記録する。
 * 定期実行の窓口（/api/cron/scrape）から呼ぶ。
 */
import { scrapeAll, type ScrapedArticle } from "@/lib/scrapers";
import { prisma } from "@/lib/prisma";
import { sourcesOf } from "@/lib/genres";
import { matchWatchlist } from "@/lib/watchlist";

/** 一度に実行する保存の数。 */
const BATCH_SIZE = 20;

/** items を BATCH_SIZE 件ずつ処理する。失敗しても残りを続け、結果は items と同じ順で返す。 */
async function settleInBatches<T>(
  items: T[],
  fn: (item: T) => Promise<unknown>
): Promise<PromiseSettledResult<unknown>[]> {
  const results: PromiseSettledResult<unknown>[] = [];
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    results.push(...(await Promise.allSettled(batch.map(fn))));
  }
  return results;
}

/**
 * 脆弱性の全記事を判定し直す。フィードから消えた記事や、ウォッチリストの変更にも追従する。
 */
async function refreshWatchTerms() {
  const rows = await prisma.article.findMany({
    where: { sourceType: { in: sourcesOf("vuln") } },
    select: { id: true, title: true, tags: true, watchTerms: true },
  });
  const changed = rows.flatMap((row) => {
    const watchTerms = matchWatchlist(row.title, row.tags);
    return watchTerms.join() === row.watchTerms.join()
      ? []
      : [{ id: row.id, watchTerms }];
  });
  const results = await settleInBatches(changed, ({ id, watchTerms }) =>
    prisma.article.update({ where: { id }, data: { watchTerms } })
  );
  const error = results.find((r) => r.status === "rejected");
  if (error) throw error.reason;
}

/** 保存の失敗を、情報源ごとに1件の失敗にまとめる。 */
function saveFailures(
  articles: ScrapedArticle[],
  results: PromiseSettledResult<unknown>[]
) {
  const bySource = new Map<string, { count: number; error: string }>();
  results.forEach((result, i) => {
    if (result.status === "fulfilled") return;
    const { sourceType } = articles[i];
    const error =
      result.reason instanceof Error
        ? result.reason.message
        : String(result.reason);
    const entry = bySource.get(sourceType) ?? { count: 0, error };
    bySource.set(sourceType, { ...entry, count: entry.count + 1 });
  });
  return [...bySource].map(([source, { count, error }]) => ({
    source: `${source} の保存（${count}件）`,
    error,
  }));
}

/** 評価値の列。取れなかった場合は空にして、保存済みの値を残す。 */
function scoreColumns({ score }: ScrapedArticle) {
  return score ? { sourceScore: score.value, scoreUnit: score.unit } : {};
}

export async function runScrape() {
  const { success, failed, articles } = await scrapeAll();

  // 同じ回で確認した記事は、同じ日時にそろえる
  const now = new Date();

  const results = await settleInBatches(articles, (article) =>
    prisma.article.upsert({
      where: { url: article.url },
      create: {
        sourceType: article.sourceType,
        title: article.title,
        url: article.url,
        publishedAt: article.publishedAt,
        tags: article.tags,
        bodyText: article.bodyText ?? null,
        ...scoreColumns(article),
        firstSeenAt: now,
        lastSeenAt: now,
        sortAt: article.publishedAt ?? now,
      },
      update: {
        title: article.title,
        publishedAt: article.publishedAt,
        tags: article.tags,
        lastSeenAt: now,
        // 公開日時がない場合は、最初に確認した日時の位置に残す
        ...(article.publishedAt ? { sortAt: article.publishedAt } : {}),
        // 本文を取得できなかった場合は既存の bodyText を保持する
        ...(article.bodyText !== undefined
          ? { bodyText: article.bodyText }
          : {}),
        ...scoreColumns(article),
      },
    })
  );
  const saved = results.filter((r) => r.status === "fulfilled").length;
  // 1件も保存できないときは DB の障害とみて、全体を失敗にする
  const firstError = results.find((r) => r.status === "rejected");
  if (firstError && saved === 0) throw firstError.reason;

  // 「一般」として保存済みの記事は AI・API連携へ移す。upsert の更新では sourceType を
  // 変えないため別に行う。分野どうしは移さないので、フィードから外れても揺れない。
  for (const category of sourcesOf("ai")) {
    const urls = articles
      .filter((a) => a.sourceType === category)
      .map((a) => a.url);
    if (urls.length === 0) continue;
    await prisma.article.updateMany({
      where: { url: { in: urls }, sourceType: { in: sourcesOf("general") } },
      data: { sourceType: category },
    });
  }

  await refreshWatchTerms();

  const result = {
    success,
    failed: [...failed, ...saveFailures(articles, results)],
    count: saved,
  };

  // 記録に失敗しても、取得そのものは成功として返す
  await prisma.scrapeRun
    .create({ data: result })
    .catch((err) => console.error("ScrapeRun の記録に失敗しました", err));

  return result;
}
