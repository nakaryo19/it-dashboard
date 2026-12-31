import { NextRequest, NextResponse } from "next/server";
import { buildListWhere, findListArticles, LIST_ORDER } from "@/lib/articles";
import { toGenre } from "@/lib/genres";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const genre = searchParams.get("genre");
  const where = await buildListWhere({
    source: searchParams.get("source"),
    status: searchParams.get("status"),
    genre: genre === null ? undefined : toGenre(genre),
  });

  const articles = await findListArticles({
    where,
    orderBy: LIST_ORDER,
  });

  return NextResponse.json(articles);
}
