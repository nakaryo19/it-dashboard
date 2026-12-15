import { NextResponse } from "next/server";
import { scrapeAll } from "@/lib/scrapers";
import { prisma } from "@/lib/prisma";
import { sourcesOf } from "@/lib/genres";

export async function POST() {
  try {
    const { success, failed, articles } = await scrapeAll();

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
          },
          update: {
            title: article.title,
            publishedAt: article.publishedAt,
            tags: article.tags,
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

    return NextResponse.json({
      success,
      failed,
      count: upserted.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
