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

/** 失敗したソース名。エラーの詳細は含めない。 */
function failedSources(failed: unknown): string[] {
  return Array.isArray(failed)
    ? failed
        .map((f) => String((f as { source?: unknown }).source ?? ""))
        .filter(Boolean)
    : [];
}

const findLatestRun = () =>
  prisma.scrapeRun.findFirst({ orderBy: { createdAt: "desc" } });

export function describeScrapeRun(
  run: { createdAt: Date; failed: unknown } | null
): ScrapeStatusView {
  if (!run) return { label: "未取得", failed: [] };

  return {
    label: `最終取得: ${formatter.format(run.createdAt)}`,
    failed: failedSources(run.failed),
  };
}

/** 直近の取得。読めなくても、一覧の表示は止めない。 */
export async function findScrapeStatus(): Promise<ScrapeStatusView> {
  try {
    return describeScrapeRun(await findLatestRun());
  } catch (err) {
    console.error("ScrapeRun の読み込みに失敗しました", err);
    return { label: "未取得", failed: [] };
  }
}

/** API 用。読めないときは、未取得と区別できるように例外のままにする。 */
export async function readScrapeStatus() {
  const run = await findLatestRun();
  return {
    lastScrapedAt: run?.createdAt ?? null,
    failed: failedSources(run?.failed),
  };
}
