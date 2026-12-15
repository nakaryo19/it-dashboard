import { XMLParser } from "fast-xml-parser";

export interface FeedItem {
  title: string;
  url: string;
  publishedAt: Date | null;
}

type Node = Record<string, unknown>;

function toDate(value: unknown): Date | null {
  const date = new Date(String(value ?? ""));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Atom の link は属性で、複数ある場合は rel="alternate" が記事のページ。 */
function atomLink(links: Node[] = []): string {
  const page = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate");
  return String(page?.["@_href"] ?? "");
}

/** RSS 2.0 と Atom の記事を取り出す。 */
export function parseFeedItems(xml: string): FeedItem[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    // &#8217; のような数値参照も文字に戻す
    htmlEntities: true,
    isArray: (name) => ["item", "entry", "link"].includes(name),
  });
  const data = parser.parse(xml);

  const rss: Node[] = data?.rss?.channel?.[0]?.item ?? data?.rss?.channel?.item ?? [];
  const atom: Node[] = data?.feed?.entry ?? [];

  return [
    ...rss.map((i) => ({
      title: String(i.title ?? ""),
      url: String((i.link as unknown[] | undefined)?.[0] ?? ""),
      publishedAt: toDate(i.pubDate),
    })),
    ...atom.map((e) => ({
      title: String(e.title ?? ""),
      url: atomLink(e.link as Node[]),
      publishedAt: toDate(e.published ?? e.updated),
    })),
  ]
    .map((item) => ({ ...item, title: item.title.trim(), url: item.url.trim() }))
    .filter((item) => item.title && item.url);
}
