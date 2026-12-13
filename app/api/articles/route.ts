import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildWhere } from "@/lib/articles";
import { toGenre } from "@/lib/genres";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const genre = searchParams.get("genre");
  const where = buildWhere({
    source: searchParams.get("source"),
    status: searchParams.get("status"),
    genre: genre === null ? undefined : toGenre(genre),
  });

  const articles = await prisma.article.findMany({
    where,
    orderBy: { publishedAt: "desc" },
  });

  return NextResponse.json(articles);
}
