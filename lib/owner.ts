/**
 * 所有者の識別。キーつき URL（?key=）で Cookie を発行し、既読・お気に入りの変更を所有者に限る。
 * Cookie にはキーそのものではなく、そのハッシュを入れる。
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const OWNER_COOKIE = "owner";
/** 約1年 */
export const OWNER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Cookie に入れる値。OWNER_KEY が未設定なら null。 */
export function ownerToken(): string | null {
  const key = process.env.OWNER_KEY;
  return key ? sha256(key) : null;
}

/** ?key= の値が OWNER_KEY と一致するか。 */
export function isOwnerKey(candidate: string | null | undefined): boolean {
  const key = process.env.OWNER_KEY;
  return Boolean(key && candidate) && safeEqual(sha256(candidate!), sha256(key!));
}

/**
 * Cookie の値から所有者かを判定する。
 * OWNER_KEY が未設定のとき、開発環境では所有者、本番環境では閲覧者にする。
 */
export function isOwnerCookie(value: string | undefined): boolean {
  const token = ownerToken();
  if (!token) return process.env.NODE_ENV !== "production";
  return Boolean(value) && safeEqual(value!, token);
}

/** Server Component と Route Handler から、リクエストの送り主が所有者かを判定する。 */
export async function isOwner(): Promise<boolean> {
  return isOwnerCookie((await cookies()).get(OWNER_COOKIE)?.value);
}
