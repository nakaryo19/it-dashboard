import { NextRequest, NextResponse } from "next/server";
import { findAllArticles } from "@/lib/articles";
import { toGenre } from "@/lib/genres";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const genre = searchParams.get("genre");
  const articles = await findAllArticles({
    source: searchParams.get("source"),
    status: searchParams.get("status"),
    genre: genre === null ? undefined : toGenre(genre),
    kev: searchParams.get("kev"),
  });

  return NextResponse.json(articles);
}
