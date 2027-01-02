import type { Score, ScoreUnit } from "./types";

/** 0以上の整数でなければ undefined。評価値が読めないことで、記事の取得を失敗させない。 */
export function toScore(value: unknown, unit: ScoreUnit): Score | undefined {
  return Number.isInteger(value) && (value as number) >= 0
    ? { value: value as number, unit }
    : undefined;
}
