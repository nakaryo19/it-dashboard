import { NextResponse, type NextRequest } from "next/server";
import {
  OWNER_COOKIE,
  OWNER_COOKIE_MAX_AGE,
  isOwnerKey,
  ownerToken,
} from "@/lib/owner";

/**
 * ?key=<OWNER_KEY> つきで開かれたら、所有者の Cookie を設定して、key を除いた URL に移動する。
 * 一致しないときは何もしない（閲覧者のまま表示する）。
 */
export function proxy(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  if (!isOwnerKey(searchParams.get("key"))) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.searchParams.delete("key");

  const response = NextResponse.redirect(url);
  response.cookies.set(OWNER_COOKIE, ownerToken()!, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: OWNER_COOKIE_MAX_AGE,
    path: "/",
  });
  return response;
}

export const config = {
  // key つきのアクセスはページだけが対象。静的ファイルと API には走らせない
  matcher: [{ source: "/", has: [{ type: "query", key: "key" }] }],
};
