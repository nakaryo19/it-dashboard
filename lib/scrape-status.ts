import { prisma } from "@/lib/prisma";

export interface ScrapeStatusView {
  /** 「最終取得: 2026/12/16 03:12」または「未取得」 */
  label: string;
  /** 失敗したソース名 */
  failed: string[];
}

const formatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function describeScrapeRun(
  run: { createdAt: Date; failed: unknown } | null
): ScrapeStatusView {
  if (!run) return { label: "未取得", failed: [] };

  const failed = Array.isArray(run.failed)
    ? run.failed.map((f) => String((f as { source?: unknown }).source ?? ""))
    : [];
  return {
    label: `最終取得: ${formatter.format(run.createdAt)}`,
    failed: failed.filter(Boolean),
  };
}

/** 直近の取得。読めなくても、一覧の表示は止めない。 */
export async function findScrapeStatus(): Promise<ScrapeStatusView> {
  try {
    const run = await prisma.scrapeRun.findFirst({
      orderBy: { createdAt: "desc" },
    });
    return describeScrapeRun(run);
  } catch (err) {
    console.error("ScrapeRun の読み込みに失敗しました", err);
    return { label: "未取得", failed: [] };
  }
}
