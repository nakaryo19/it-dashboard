import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fetchWithTimeout, TIMEOUT_MS } from "@/lib/scrapers/fetch";

afterEach(() => jest.restoreAllMocks());

/** 応答しない fetch。signal で打ち切られたときだけ失敗する。 */
const hang = (_url: unknown, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
  });

test("10秒の signal を、元の指定を保ったまま渡す", async () => {
  const timeout = jest.spyOn(AbortSignal, "timeout");
  const fetchMock = jest
    .spyOn(global, "fetch")
    .mockResolvedValue(new Response("ok"));

  await fetchWithTimeout("https://x.test", { headers: { "User-Agent": "a" } });

  expect(TIMEOUT_MS).toBe(10_000);
  expect(timeout).toHaveBeenCalledWith(10_000);
  expect(fetchMock).toHaveBeenCalledWith("https://x.test", {
    headers: { "User-Agent": "a" },
    signal: timeout.mock.results[0].value,
  });
});

test("応答しない通信は、時間切れで失敗する", async () => {
  jest.spyOn(global, "fetch").mockImplementation(hang);

  await expect(fetchWithTimeout("https://x.test", {}, 20)).rejects.toMatchObject({
    name: "TimeoutError",
  });
});

test("スクレイパーは fetch を直接呼ばない", () => {
  const dir = join(process.cwd(), "lib/scrapers");
  const direct = readdirSync(dir)
    .filter((name) => name !== "fetch.ts")
    .filter((name) =>
      /(?<![A-Za-z])fetch\(/.test(readFileSync(join(dir, name), "utf8"))
    );

  expect(direct).toEqual([]);
});
