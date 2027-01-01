import { NextRequest, NextResponse } from "next/server";
import { findApiArticles } from "@/lib/articles";
import { toGenre } from "@/lib/genres";

const MAX_LIMIT = 100;

const ISO_WITH_ZONE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/** タイムゾーンつきの日時だけを受け付ける。読めなければ null。 */
function parseSince(value: string): Date | null {
  // 符号化されていない「+09:00」の + は、空白として届く
  const text = value.replace(" ", "+");
  if (!ISO_WITH_ZONE.test(text)) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

const badRequest = (error: string) =>
  NextResponse.json({ error }, { status: 400 });

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const genre = searchParams.get("genre");

  // 無視すると全件が返り、呼び出し側が誤りに気づけないので 400 にする
  const sinceParam = searchParams.get("since");
  const since = sinceParam === null ? undefined : parseSince(sinceParam);
  if (since === null) {
    return badRequest(
      "since はタイムゾーンつきの ISO 8601 の日時で指定してください（例: 2027-01-01T06:00:00+09:00）"
    );
  }
  const limitParam = searchParams.get("limit");
  if (limitParam !== null && !/^0*[1-9]\d*$/.test(limitParam)) {
    return badRequest("limit は1以上の整数で指定してください");
  }

  const articles = await findApiArticles(
    {
      source: searchParams.get("source"),
      status: searchParams.get("status"),
      genre: genre === null ? undefined : toGenre(genre),
      kev: searchParams.get("kev"),
    },
    {
      since,
      limit:
        limitParam === null
          ? undefined
          : Math.min(Number(limitParam), MAX_LIMIT),
    }
  );

  return NextResponse.json(articles);
}
