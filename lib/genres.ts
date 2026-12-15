/**
 * ソースとジャンルの対応。クライアントからも使うので、サーバー専用の依存を持たせない。
 */
import type { SourceType } from "@/lib/scrapers/types";

export const GENRES = {
  general: {
    label: "一般",
    filterLabel: "ソース",
    sources: [
      { value: "ZENN", label: "Zenn" },
      { value: "QIITA", label: "Qiita" },
      { value: "GITHUB_TRENDING", label: "GitHub" },
      { value: "HACKER_NEWS", label: "HN" },
    ],
  },
  vuln: {
    label: "脆弱性",
    filterLabel: "ソース",
    sources: [
      { value: "JPCERT", label: "JPCERT/CC" },
      { value: "IPA", label: "IPA" },
      { value: "CISA_KEV", label: "CISA KEV" },
    ],
  },
  ai: {
    label: "AI・API連携",
    // このジャンルの SourceType は情報源ではなく分野
    filterLabel: "分野",
    sources: [
      { value: "AI_GATEWAY", label: "AI Gateway・API" },
      { value: "AI_LLM", label: "MCP・LLM" },
      { value: "AI_DEVTOOLS", label: "開発ツール" },
    ],
  },
} satisfies Record<
  string,
  {
    label: string;
    filterLabel: string;
    sources: { value: SourceType; label: string }[];
  }
>;

export type Genre = keyof typeof GENRES;

export const DEFAULT_GENRE: Genre = "general";

/** 未指定や未知の値は「一般」にする。 */
export function toGenre(value: unknown): Genre {
  return typeof value === "string" && Object.hasOwn(GENRES, value)
    ? (value as Genre)
    : DEFAULT_GENRE;
}

export function sourcesOf(genre: Genre): SourceType[] {
  return GENRES[genre].sources.map((s) => s.value);
}
