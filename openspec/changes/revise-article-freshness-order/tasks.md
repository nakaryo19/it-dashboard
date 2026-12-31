# Tasks

## 1. スキーマと移行

- [x] 1.1 `prisma/schema.prisma` の `Article` に `firstSeenAt`・`lastSeenAt`・`sortAt`（`DateTime @default(now())`）を追加し、`npx prisma generate` と `npx tsc --noEmit` が通ることを確認する
- [x] 1.2 マイグレーション SQL を手書きで作る（列の追加と design.md の初期値の `UPDATE`）。Neon のブランチに `migrate deploy` し、適用前後で記事数・既読数・お気に入り数が同じこと、`lastSeenAt` が `updatedAt` と一致することを SQL で確認する。あわせて、GitHub の記事の `updatedAt` の最大値が直近の `ScrapeRun` の日時に近いことを確認する（違えば初期値の決め方を見直す）

## 2. 取得と一覧

- [x] 2.1 `lib/run-scrape.ts` で確認日時と `sortAt` を保存する。`__tests__/api/cron-scrape.test.ts` で、作成時の3つの値、更新時に `firstSeenAt` を変えないこと、`publishedAt` が NULL のとき更新で `sortAt` を変えないこと、同じ回は同じ日時になることを確認する
- [x] 2.2 `lib/articles.ts` に鮮度の条件を追加し、並びを `sortAt desc, id desc` にする。`__tests__/lib/` で、並び順、`findMany` と `count` の両方に条件が付くこと、境が最新の確認日時の3日前であること、GitHub の記事がなければ条件がないことを確認する
- [x] 2.3 `app/api/articles/route.ts` に同じ並びと条件を適用する。`__tests__/api/articles.test.ts` を更新し、検索（`findArticlesInOrder`）には条件が付かないことも確認する

## 3. 統合確認

- [x] 3.1 `npm run lint`、`npm test`、`npx tsc --noEmit`、`node scripts/check-constraints.mjs`、`npx openspec validate --all --strict` が通ることを確認する
- [x] 3.2 移行済みのブランチ DB で `npm run test:e2e` が通ることを確認する
- [x] 3.3 同じ DB で取得を1回実行し、「一般」の1ページ目に Zenn・Qiita・HN・GitHub が出ることを確認する。最後の確認が4日以上前の GitHub の記事のうち、未読は出ず、既読・お気に入りは出ることを SQL の結果と画面で照合する

## Workflow follow-up

- 本番 DB に `npx prisma migrate deploy` を適用してから、PR をマージする（人が実行する）
- デプロイ後の最初の定期実行のあと、本番の1ページ目を確認する
- change を archive する
