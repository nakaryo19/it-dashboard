import { fetchWithTimeout } from "./fetch";
import { RANSOMWARE_TAG } from "@/lib/watchlist";
import type { ScrapedArticle } from "./types";

const FEED_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

/** 全件は一覧に対して多すぎるので、追加日が直近のものだけを取り込む。 */
const RECENT_DAYS = 30;

interface KevItem {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription?: string;
  knownRansomwareCampaignUse?: string;
}

export async function scrapeCisaKev(): Promise<ScrapedArticle[]> {
  const res = await fetchWithTimeout(FEED_URL, {
    headers: { "User-Agent": "it-dashboard/1.0" },
  });
  if (!res.ok) throw new Error(`CISA KEV error: ${res.status}`);

  const data: { vulnerabilities?: KevItem[] } = await res.json();
  if (!Array.isArray(data.vulnerabilities)) {
    throw new Error("CISA KEV error: unexpected format");
  }

  const cutoff = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  return data.vulnerabilities
    .filter((v) => v.dateAdded >= cutoff)
    .map((v) => ({
      sourceType: "CISA_KEV" as const,
      title: `${v.cveID}: ${v.vulnerabilityName}`,
      url: `https://nvd.nist.gov/vuln/detail/${v.cveID}`,
      publishedAt: new Date(v.dateAdded),
      tags: [
        // カードはタグを5件までしか出さないので、重要なものを先に置く
        ...(v.knownRansomwareCampaignUse === "Known" ? [RANSOMWARE_TAG] : []),
        ...new Set([v.vendorProject, v.product]),
      ],
      bodyText: v.shortDescription?.trim() || undefined,
    }));
}
