/**
 * 自分の技術スタックのウォッチリスト。脆弱性の記事のタイトルとタグで判定する。
 * 名前を足すと、次の取得で保存済みの記事にも反映される。
 */
const WATCHLIST: [name: string, pattern: string][] = [
  ["PHP", "PHP"],
  ["Node.js", "Node\\.js"],
  ["Laravel", "Laravel"],
  ["Symfony", "Symfony"],
  ["React", "React"],
  ["Next.js", "Next\\.js"],
  ["Vue.js", "Vue(?:\\.js)?"],
  ["NestJS", "NestJS"],
  ["Hono", "Hono"],
  ["AWS", "AWS|Amazon Web Services"],
  ["Docker", "Docker"],
  ["Terraform", "Terraform"],
  ["PostgreSQL", "PostgreSQL"],
  ["MySQL", "MySQL"],
  ["nginx", "nginx"],
];

// 日本語に隣接しても一致させるため、\b ではなく前後が英数字でないことを条件にする
const MATCHERS = WATCHLIST.map(([name, pattern]) => ({
  name,
  regex: new RegExp(`(?<![A-Za-z0-9])(?:${pattern})(?![A-Za-z0-9])`, "i"),
}));

/** CISA KEV でランサムウェアでの悪用が確認されている記事に付けるタグ。 */
export const RANSOMWARE_TAG = "ランサムウェア悪用";

export function matchWatchlist(title: string, tags: string[]): string[] {
  const text = [title, ...tags].join("\n");
  return MATCHERS.filter((m) => m.regex.test(text)).map((m) => m.name);
}
