import { timingSafeEqual } from "node:crypto";

/**
 * Authorization: Bearer <CRON_SECRET> を検証する。
 * CRON_SECRET が未設定なら、設定漏れで窓口が開かないよう、すべて拒否する。
 */
export function isAuthorizedCron(authorization: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !authorization) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(authorization);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
