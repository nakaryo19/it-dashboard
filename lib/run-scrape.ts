/**
 * 全ソースから記事を取得して保存し、結果を ScrapeRun に記録する。
 * 定期実行の窓口（/api/cron/scrape）から呼ぶ。
 */
import { scrapeAll } from "@/lib/scrapers";
import { prisma } from "@/lib/prisma";
import { sourcesOf } from "@/lib/genres";
import { matchWatchlist } from "@/lib/watchlist";

/**
 * 脆弱性の全記事を判定し直す。フィードから消えた記事や、ウォッチリストの変更にも追従する。
 */
async function refreshWatchTerms() {
  const rows = await prisma.article.findMany({
    where: { sourceType: { in: sourcesOf("vuln") } },
    select: { id: true, title: true, tags: true, watchTerms: true },
  });
  await Promise.all(
    rows.flatMap((row) => {
      const watchTerms = matchWatchlist(row.title, row.tags);
      return watchTerms.join() === row.watchTerms.join()
        ? []
        : [prisma.article.update({ where: { id: row.id }, data: { watchTerms } })];
    })
  );
}

export async function runScrape() {
  const { success, failed, articles } = await scrapeAll();

  // 同じ回で確認した記事は、同じ日時にそろえる
  const now = new Date();

  const upserted = await Promise.all(
    articles.map((article) =>
      prisma.article.upsert({
        where: { url: article.url },
        create: {
          sourceType: article.sourceType,
          title: article.title,
          url: article.url,
          publishedAt: article.publishedAt,
          tags: article.tags,
          bodyText: article.bodyText ?? null,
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
        },
      })
    )
  );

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

  const result = { success, failed, count: upserted.length };

  // 記録に失敗しても、取得そのものは成功として返す
  await prisma.scrapeRun
    .create({ data: result })
    .catch((err) => console.error("ScrapeRun の記録に失敗しました", err));

  return result;
}
