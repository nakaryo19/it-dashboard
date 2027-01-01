import { matchWatchlist } from "@/lib/watchlist";

test.each([
  "PHP", "Node.js", "Laravel", "Symfony", "React", "Next.js", "Vue.js",
  "NestJS", "Hono", "AWS", "Docker", "Terraform", "PostgreSQL", "MySQL", "nginx",
])("%s を日本語に隣接していても判定する", (name) => {
  expect(matchWatchlist(`注意喚起${name}における脆弱性`, [])).toEqual([name]);
});

test("タグと別名、大文字小文字の違いを判定する", () => {
  expect(matchWatchlist("CVE-1", ["Vercel", "Next.js"])).toEqual(["Next.js"]);
  expect(matchWatchlist("Vue の脆弱性", [])).toEqual(["Vue.js"]);
  expect(matchWatchlist("Amazon Web Services", [])).toEqual(["AWS"]);
  expect(matchWatchlist("NGINX and php", [])).toEqual(["PHP", "nginx"]);
});

test("別の単語の一部は該当にしない", () => {
  for (const title of ["Reactor の脆弱性", "phpMyAdmin の脆弱性", "Amazon Kindle"]) {
    expect(matchWatchlist(title, [])).toEqual([]);
  }
});
