import { fetchWithTimeout } from "./fetch";
import { toScore } from "./score";
import type { ScrapedArticle, Score } from "./types";

const TRENDING_URL = "https://github.com/trending";

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, body: string) => {
    if (body[0] === "#") {
      const code =
        body[1].toLowerCase() === "x"
          ? parseInt(body.slice(2), 16)
          : parseInt(body.slice(1), 10);
      try {
        return String.fromCodePoint(code);
      } catch {
        return whole;
      }
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? whole;
  });
}

/**
 * h2 以降で最初の <p> をリポジトリの説明文として取り出す。
 * タグ除去 → エンティティのデコード → 空白の正規化。取れなければ undefined。
 */
function extractDescription(block: string): string | undefined {
  const afterTitle = block.replace(/^[\s\S]*?<\/h2>/i, "");
  const pMatch = afterTitle.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (!pMatch) return undefined;
  const text = decodeEntities(pMatch[1].replace(/<[^>]*>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
  return text || undefined;
}

/** 「1,564 stars today」の数を取り出す。表記がなければ undefined。 */
function extractStarsToday(block: string): Score | undefined {
  const match = block.match(/([\d,]+)\s+stars?\s+today/i);
  return match
    ? toScore(Number(match[1].replace(/,/g, "")), "STARS_TODAY")
    : undefined;
}

export async function scrapeGitHubTrending(): Promise<ScrapedArticle[]> {
  const res = await fetchWithTimeout(TRENDING_URL, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; it-dashboard/1.0)",
    },
  });
  if (!res.ok) throw new Error(`GitHub Trending error: ${res.status}`);

  const html = await res.text();
  const articles: ScrapedArticle[] = [];

  // Extract <article class="Box-row"> blocks
  const articleRegex = /<article[^>]*class="[^"]*Box-row[^"]*"[^>]*>([\s\S]*?)<\/article>/gi;
  let match: RegExpExecArray | null;

  while ((match = articleRegex.exec(html)) !== null) {
    const block = match[1];

    // Repository name: <h2 ...><a href="/owner/repo">
    const repoMatch = block.match(/<h2[^>]*>[\s\S]*?<a[^>]+href="\/([^"]+)"[^>]*>/i);
    if (!repoMatch) continue;
    const repoPath = repoMatch[1].trim();
    const url = `https://github.com/${repoPath}`;

    // Title from repo path (e.g. "owner/repo" → "owner/repo")
    const title = repoPath;

    // Language badge
    const langMatch = block.match(
      /<span[^>]+itemprop="programmingLanguage"[^>]*>\s*([^<]+)\s*<\/span>/i
    );
    const tags = langMatch ? [langMatch[1].trim()] : [];

    articles.push({
      sourceType: "GITHUB_TRENDING" as const,
      title,
      url,
      publishedAt: null,
      tags,
      bodyText: extractDescription(block),
      score: extractStarsToday(block),
    });
  }

  // ページの表記が変わると静かに消えるので、気づけるようにする
  if (articles.length > 0 && articles.every((a) => !a.score)) {
    console.warn("GitHub Trending: スターの増加数を読み取れませんでした");
  }

  return articles;
}
