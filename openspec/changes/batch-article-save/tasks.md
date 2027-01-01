# Tasks

## 1. 保存の分割

- [x] 1.1 `lib/run-scrape.ts` の保存とウォッチリストの更新を20件ずつにする。テストで、同時に実行中の数が20を超えないことと、全件が処理されることを確認する
- [x] 1.2 保存の失敗を情報源ごとに `failed` へ入れる。テストで、1件の失敗で残りが保存されること、件数と `ScrapeRun` の記録、全件の失敗で 500 になること、記事が0件のときは失敗にならないことを確認する

## 2. インデックス

- [x] 2.1 `prisma/schema.prisma` に2つのインデックスを追加し、マイグレーション SQL を作る。`prisma migrate diff` でスキーマと SQL にずれがないこと、`npx tsc --noEmit` が通ることを確認する

## 3. 統合確認

- [x] 3.1 `npm run lint`、`npm test`、`npx tsc --noEmit`、`node scripts/check-constraints.mjs`、`npx openspec validate --all --strict` が通ることを確認する
- [x] 3.2 使い捨ての DB と実際のフィードで取得し、件数と所要時間を変更前と比べる。保存できない記事を1件混ぜ、残りが保存されて画面に失敗が出ることを確認する。`npm run test:e2e` が通ることを確認する
- [x] 3.3 本番から作った Neon ブランチにマイグレーションを適用し、一覧のクエリでインデックスが使われることを `EXPLAIN` で確認する

## Workflow follow-up

- #48 を本番の定期実行で確認してからマージする
- 本番 DB にマイグレーションを適用する（人が実行する）
- マージ後の定期実行で失敗がないことを確認し、change を archive する
