import { isSearchEnabled } from "@/lib/ai-service";

describe("isSearchEnabled", () => {
  const original = process.env;

  afterEach(() => {
    process.env = original;
  });

  it.each([
    ["http://localhost:8000", "key", true],
    ["http://localhost:8000", "", false],
    ["", "key", false],
    [undefined, undefined, false],
  ])("URL=%p, KEY=%p のとき %p", (url, key, expected) => {
    process.env = { ...original, AI_SERVICE_URL: url, AI_SERVICE_API_KEY: key };
    expect(isSearchEnabled()).toBe(expected);
  });
});
