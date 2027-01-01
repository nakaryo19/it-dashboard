/** 普段の応答は1秒未満。遅いだけの情報源を切らないように、長めに取る。 */
export const TIMEOUT_MS = 10_000;

/**
 * 情報源への通信はすべてこれを使う。応答しない情報源が、取得全体を止めないようにする。
 * signal は本文の読み取りにも効くので、受信が途中で止まった場合も打ち切る。
 */
export function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = TIMEOUT_MS
): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
}
