import { XMLParser } from "fast-xml-parser";

export interface RdfItem {
  title: string;
  url: string;
  publishedAt: Date | null;
}

/** RSS 1.0（RDF）の item を取り出す。JPCERT/CC と IPA が使う形式。 */
export function parseRdfItems(xml: string): RdfItem[] {
  const parser = new XMLParser({ isArray: (name) => name === "item" });
  const items: Record<string, unknown>[] = parser.parse(xml)?.["rdf:RDF"]?.item ?? [];

  return items.flatMap((item) => {
    const title = String(item.title ?? "").trim();
    const url = String(item.link ?? "").trim();
    if (!title || !url) return [];
    const date = new Date(String(item["dc:date"] ?? ""));
    return [
      { title, url, publishedAt: Number.isNaN(date.getTime()) ? null : date },
    ];
  });
}
