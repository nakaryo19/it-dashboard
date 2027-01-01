import { NextResponse } from "next/server";
import { readScrapeStatus } from "@/lib/scrape-status";

/** 直近の取得の日時と、失敗したソース名。 */
export async function GET() {
  try {
    return NextResponse.json(await readScrapeStatus());
  } catch (err) {
    console.error("ScrapeRun の読み込みに失敗しました", err);
    return NextResponse.json(
      { error: "取得の状態を読み込めませんでした" },
      { status: 500 }
    );
  }
}
