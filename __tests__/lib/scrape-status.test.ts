jest.mock("@/lib/prisma", () => ({
  prisma: { scrapeRun: { findFirst: jest.fn() } },
}));

import { describeScrapeRun, findScrapeStatus } from "@/lib/scrape-status";
import { prisma } from "@/lib/prisma";

const findFirst = prisma.scrapeRun.findFirst as jest.Mock;

describe("describeScrapeRun", () => {
  test("日時を日本時間で表示する", () => {
    // 2026-12-15 18:12 UTC は日本時間の 12/16 03:12
    const run = { createdAt: new Date("2026-12-15T18:12:00Z"), failed: [] };

    expect(describeScrapeRun(run)).toEqual({
      label: "最終取得: 2026/12/16 03:12",
      failed: [],
    });
  });

  test("失敗したソース名を取り出す", () => {
    const run = {
      createdAt: new Date("2026-12-15T18:12:00Z"),
      failed: [
        { source: "Qiita(MCP)", error: "403" },
        { source: "Kong", error: "500" },
      ],
    };

    expect(describeScrapeRun(run).failed).toEqual(["Qiita(MCP)", "Kong"]);
  });

  test("記録がなければ「未取得」", () => {
    expect(describeScrapeRun(null)).toEqual({ label: "未取得", failed: [] });
  });
});

describe("findScrapeStatus", () => {
  test("読み込みに失敗しても、例外にせず「未取得」を返す", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    findFirst.mockRejectedValueOnce(new Error("table missing"));

    expect(await findScrapeStatus()).toEqual({ label: "未取得", failed: [] });
  });
});
