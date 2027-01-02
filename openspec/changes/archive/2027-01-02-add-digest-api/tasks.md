# Tasks

## 1. 記事 API

- [x] 1.1 `lib/articles.ts` で `since` と `limit` を扱う。テストで、`firstSeenAt` の条件が他の条件と併用されること、脆弱性ジャンルの2つのまとまりを合わせて `limit` を超えないこと、ページ送りの既存テストが変わらず通ることを確認する
- [x] 1.2 `app/api/articles/route.ts` で値を検証し、8項目だけを返す。`__tests__/api/articles.test.ts` で、400 になる値、`+09:00` の両方の書き方、100件への丸め、返す項目を確認する

## 2. 取得の状態

- [x] 2.1 `GET /api/status` を追加し、画面の表示と処理を共有する。テストで、記録あり・なし・読み込み失敗（500）と、エラーの詳細を返さないことを確認する。画面側の既存テストが変わらず通ることも確認する
- [x] 2.2 README に2つの API の使い方を書き、例の URL が動くことを 3.2 で確認する

## 3. 統合確認

- [x] 3.1 `npm run lint`、`npm test`、`npx tsc --noEmit`、`node scripts/check-constraints.mjs`、`npx openspec validate --all --strict` が通ることを確認する
- [x] 3.2 使い捨ての DB に実際のフィードを取得し、README の例、`since` の前後での件数、`limit`、`/api/status` が取得のたびに変わることを確認する。`npm run test:e2e` が通ることを確認する

## Workflow follow-up

- デプロイ後に本番の2つの API を確認し、change を archive する
