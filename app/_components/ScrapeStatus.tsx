import { findScrapeStatus } from "@/lib/scrape-status";

/** 直近の取得の日時と、失敗したソース。取得は定期実行なので、結果はここで確認する。 */
export default async function ScrapeStatus() {
  const { label, failed } = await findScrapeStatus();

  return (
    <div data-testid="scrape-status" className="text-right text-xs text-zinc-500">
      <p>{label}</p>
      {failed.length > 0 && (
        <p data-testid="scrape-failed" className="text-red-500">
          失敗: {failed.join("・")}
        </p>
      )}
    </div>
  );
}
