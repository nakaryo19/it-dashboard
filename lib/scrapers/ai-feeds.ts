/**
 * 「AI・API連携」ジャンルの情報源。分野が SourceType、情報源の名前はタグの先頭に入れる。
 */
import { fetchWithTimeout } from "./fetch";
import { parseFeedItems } from "./feed";
import { normalizeBody } from "./qiita";
import { ratedSinceQuery } from "./rating";
import { toScore } from "./score";
import { fetchRankedZenn } from "./zenn";
import type { ScrapedArticle, SourceType } from "./types";

type Category = Extract<SourceType, "AI_GATEWAY" | "AI_LLM" | "AI_DEVTOOLS">;

interface Feed {
  category: Category;
  /** 取得に失敗したときに表示する名前 */
  name: string;
  url: string;
  tags: string[];
  titlePrefix?: string;
}

const zenn = (category: Category, topic: string): Feed => ({
  category,
  name: `Zenn(${topic})`,
  url: `https://zenn.dev/topics/${topic}/feed`,
  tags: ["Zenn", topic],
});

const official = (
  category: Category,
  name: string,
  url: string,
  titlePrefix?: string
): Feed => ({ category, name, url, tags: [name], titlePrefix });

export const AI_FEEDS: Feed[] = [
  ...["apigateway", "kong", "aigateway", "mulesoft"].map((t) =>
    zenn("AI_GATEWAY", t)
  ),
  official("AI_GATEWAY", "Kong", "https://konghq.com/feed"),
  official("AI_GATEWAY", "MuleSoft", "https://blogs.mulesoft.com/feed/"),
  official("AI_LLM", "MCP Blog", "https://blog.modelcontextprotocol.io/index.xml"),
  official(
    "AI_DEVTOOLS",
    "GitHub Changelog",
    "https://github.blog/changelog/label/copilot/feed/"
  ),
  official(
    "AI_DEVTOOLS",
    "Claude Code",
    "https://github.com/anthropics/claude-code/releases.atom",
    // リリースのタイトルは版番号だけなので、製品名を付ける
    "Claude Code "
  ),
];

const HEADERS = { "User-Agent": "it-dashboard/1.0" };

/**
 * RSS は投稿直後の記事ばかりで評価が付いていないため、週間ランキングから選ぶ。
 * 記事の多い情報源は、いいねがこの数以上の記事に絞る（一般の Zenn と同じ基準）。
 */
async function scrapeRankedZenn(
  category: Category,
  topic: string
): Promise<ScrapedArticle[]> {
  const articles = await fetchRankedZenn(`Zenn(${topic})`, {
    topicname: topic,
    order: "weekly",
  });
  return articles.map((a) => ({
    ...a,
    sourceType: category,
    tags: ["Zenn", topic],
  }));
}

async function scrapeFeed(feed: Feed): Promise<ScrapedArticle[]> {
  const res = await fetchWithTimeout(feed.url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${feed.name} feed error: ${res.status}`);

  return parseFeedItems(await res.text()).map((item) => ({
    ...item,
    sourceType: feed.category,
    title: `${feed.titlePrefix ?? ""}${item.title}`,
    tags: feed.tags,
  }));
}

const RANKED_ZENN_TOPICS: [Category, string][] = [
  ["AI_LLM", "mcp"],
  ["AI_LLM", "llm"],
  ["AI_LLM", "bedrock"],
  ["AI_LLM", "anthropic"],
  ["AI_LLM", "openai"],
  ["AI_DEVTOOLS", "claudecode"],
  ["AI_DEVTOOLS", "githubcopilot"],
];

// 未認証の Qiita API は1時間60回までなので、リクエストは2回にまとめる
const GATEWAY_QUERY = ["Kong", "APIGateway", "MuleSoft"]
  .map((t) => `tag:${t}`)
  .join(" OR ");

/** 記事の多い MCP タグは、直近30日でストックのある記事に絞る。 */
function mcpQuery(): string {
  return `tag:MCP ${ratedSinceQuery(30)}`;
}

const GATEWAY_TAGS = new Set(["kong", "apigateway", "mulesoft"]);

interface QiitaItem {
  title: string;
  url: string;
  created_at: string;
  tags: { name: string }[];
  body?: unknown;
  stocks_count?: unknown;
}

async function scrapeAiQiita(
  name: string,
  query: string
): Promise<ScrapedArticle[]> {
  const res = await fetchWithTimeout(
    `https://qiita.com/api/v2/items?per_page=50&query=${encodeURIComponent(query)}`,
    { headers: HEADERS }
  );
  if (!res.ok) throw new Error(`${name} API error: ${res.status}`);

  const items: QiitaItem[] = await res.json();
  return items.map((item) => {
    const tags = item.tags.map((t) => t.name);
    return {
      sourceType: tags.some((t) => GATEWAY_TAGS.has(t.toLowerCase()))
        ? ("AI_GATEWAY" as const)
        : ("AI_LLM" as const),
      title: item.title,
      url: item.url,
      publishedAt: new Date(item.created_at),
      tags: ["Qiita", ...tags],
      bodyText: normalizeBody(item.body),
      score: toScore(item.stocks_count, "STOCKS"),
    };
  });
}

/** フィード1件を1タスクにして、失敗を名前ごとに報告できるようにする。 */
export const aiScrapers: {
  source: SourceType;
  name: string;
  fn: () => Promise<ScrapedArticle[]>;
}[] = [
  ...AI_FEEDS.map((feed) => ({
    source: feed.category,
    name: feed.name,
    fn: () => scrapeFeed(feed),
  })),
  ...RANKED_ZENN_TOPICS.map(([category, topic]) => ({
    source: category,
    name: `Zenn(${topic})`,
    fn: () => scrapeRankedZenn(category, topic),
  })),
  {
    source: "AI_LLM",
    name: "Qiita(MCP)",
    fn: () => scrapeAiQiita("Qiita(MCP)", mcpQuery()),
  },
  {
    source: "AI_GATEWAY",
    name: "Qiita(API)",
    fn: () => scrapeAiQiita("Qiita(API)", GATEWAY_QUERY),
  },
];
