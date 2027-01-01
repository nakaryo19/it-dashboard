jest.mock("@/lib/prisma", () => ({
  prisma: { scrapeRun: { findFirst: jest.fn() } },
}));

import { GET } from "@/app/api/status/route";
import { prisma } from "@/lib/prisma";

const findFirst = prisma.scrapeRun.findFirst as jest.Mock;

test("直近の取得の日時と失敗したソース名を返し、エラーの詳細は返さない", async () => {
  findFirst.mockResolvedValueOnce({
    createdAt: new Date("2026-12-31T21:30:00Z"),
    failed: [{ source: "ZENN", error: "secret detail" }],
  });

  const res = await GET();

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    lastScrapedAt: "2026-12-31T21:30:00.000Z",
    failed: ["ZENN"],
  });
  expect(findFirst).toHaveBeenCalledWith({ orderBy: { createdAt: "desc" } });
});

test("記録がなければ null と空の一覧を返す", async () => {
  findFirst.mockResolvedValueOnce(null);

  expect(await (await GET()).json()).toEqual({ lastScrapedAt: null, failed: [] });
});

test("読み込みに失敗したら、未取得と区別して 500 を返す", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  findFirst.mockRejectedValueOnce(new Error("db down"));

  const res = await GET();

  expect(res.status).toBe(500);
  expect(JSON.stringify(await res.json())).not.toContain("db down");
});
